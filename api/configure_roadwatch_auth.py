"""One-time local setup. Never prints credentials or resets existing accounts."""
import os, re, sys, zipfile, getpass
from pathlib import Path
from dotenv import dotenv_values, set_key
ROOT=Path(__file__).resolve().parent
ENV=ROOT/'.env'
CONFIG=ROOT/'roadwatch-auth.local.env'

def restore_database_config():
    if dotenv_values(ENV).get('DATABASE_URL') or os.getenv('DATABASE_URL'):
        return
    print('DATABASE_URL missing. Select your original api.zip to recover the original configuration.')
    raw=input('Full path to ORIGINAL api.zip (drag it here, then Enter): ').strip().strip('"')
    with zipfile.ZipFile(raw) as z:
        candidates=[n for n in z.namelist() if n.replace('\\','/').rstrip('/') in ('api/.env','.env')]
        if len(candidates)!=1: raise RuntimeError('Original .env not found in the selected ZIP.')
        original=z.read(candidates[0]).decode('utf-8-sig')
    from io import StringIO
    url=dotenv_values(stream=StringIO(original)).get('DATABASE_URL')
    if not url: raise RuntimeError('The original ZIP does not contain DATABASE_URL.')
    if not ENV.exists(): ENV.write_text(original,encoding='utf-8')
    else: set_key(str(ENV),'DATABASE_URL',url)
    print('Original PostgreSQL configuration restored without displaying the credentials.')

def main():
    restore_database_config()
    from database import engine
    from sqlalchemy import text
    with engine.connect() as con: con.execute(text('SELECT 1'))
    print('PostgreSQL connection successful.' if engine.dialect.name=='postgresql' else 'Database connection successful. Warning: configured engine is not PostgreSQL.')
    import roadwatch_admin_auth as auth
    # Initialize from existing data before asking for Gmail. Do not overwrite any password.
    auth.initialize_admin()
    with engine.connect() as con:
        admins=con.execute(text("SELECT username FROM rw_accounts WHERE role='admin'")).scalars().all()
    if not admins:
        print('No saved admin was found in the original SQLite file or PostgreSQL.')
        print('If you have a backup of roadwatch_admin_auth.sqlite3, restore it now and rerun this script.')
        if input('Otherwise, recover access using the EXACT original username/password? [y/N]: ').strip().lower()!='y':
            print('Stopped without changing any password.'); return
        username=input('Your original administrator username: ').strip()
        password=getpass.getpass('Your ORIGINAL administrator password (hidden): ')
        if not username or not password: raise RuntimeError('Original username and password are required.')
        if getpass.getpass('Repeat the same original password: ')!=password: raise RuntimeError('Passwords do not match. Nothing changed.')
        os.environ['ROADWATCH_ADMIN_USERNAME']=username; os.environ['ROADWATCH_ADMIN_PASSWORD']=password
        try: auth.initialize_admin()
        finally: os.environ.pop('ROADWATCH_ADMIN_PASSWORD',None); del password
        admins=[username]
    print('Existing admin account(s): '+', '.join(admins))
    if len(admins)!=1:
        raise RuntimeError('Multiple legacy administrators found. Set ROADWATCH_ADMIN_USERNAME to the original approval administrator before running this script.')
    gmail=input('Administrator Gmail address (used for registration approval and admin login): ').strip().lower()
    if not re.fullmatch(r'[^\s@]+@gmail\.com',gmail): raise RuntimeError('Enter a valid Gmail address.')
    app_password=getpass.getpass('Gmail App Password (16 characters, NOT your Gmail login password; hidden): ').replace(' ','')
    if not re.fullmatch(r'[a-zA-Z0-9]{16}',app_password): raise RuntimeError('Enter the 16-character Google App Password.')
    # Verify actual SMTP before storing new settings; on failure prior configuration stays unchanged.
    os.environ['ROADWATCH_SMTP_EMAIL']=gmail; os.environ['ROADWATCH_APPROVAL_EMAIL']=gmail; os.environ['ROADWATCH_SMTP_APP_PASSWORD']=app_password
    auth.send_email(gmail,'RoadWatch email setup test','RoadWatch successfully connected to Gmail. No login or account password was changed.')
    with engine.connect() as con:
        if con.execute(text('SELECT 1 FROM rw_accounts WHERE email=:e AND username!=:u'),{'e':gmail,'u':admins[0]}).first(): raise RuntimeError('That email is already assigned to another user.')
    CONFIG.touch(exist_ok=True)
    for k,v in [('ROADWATCH_SMTP_EMAIL',gmail),('ROADWATCH_APPROVAL_EMAIL',gmail),('ROADWATCH_SMTP_APP_PASSWORD',app_password)]: set_key(str(CONFIG),k,v)
    auth.initialize_admin()
    print('SUCCESS: Gmail test sent, admin email saved in database, admin password unchanged. Restart FastAPI.')

if __name__=='__main__':
    try: main()
    except Exception as e:
        # Avoid printing DB URLs or SMTP details that could contain secrets.
        if isinstance(e,RuntimeError): print('Setup stopped: '+str(e))
        elif hasattr(e,'detail'): print('Setup stopped: '+str(e.detail))
        else: print('Setup stopped: '+type(e).__name__+'. Check original database configuration, PostgreSQL service, and internet access.')
        sys.exit(1)
