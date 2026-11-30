"""Email-only presentation layer. No database, OTP or session logic."""
from email.message import EmailMessage
from email.utils import formataddr, make_msgid
from html import escape
from pathlib import Path

LOGO = Path(__file__).with_name('roadwatch_email_logo.png')

def build_message(sender, recipient, subject, content, *, purpose=None, code=None, name=None, applicant_email=None):
    msg = EmailMessage()
    msg['From'] = formataddr(('RoadWatch Security', sender))
    msg['To'] = recipient
    msg['Subject'] = subject
    msg.set_content(content)
    cid = make_msgid(domain='roadwatch.local')
    try:
        logo = LOGO.read_bytes()
    except OSError:
        logo = None
    html = render_email(purpose=purpose, code=code, name=name, applicant_email=applicant_email,
                        content=content, logo_src='cid:'+cid[1:-1] if logo else None)
    msg.add_alternative(html, subtype='html')
    if logo:
        msg.get_payload()[-1].add_related(logo, maintype='image', subtype='png', cid=cid,
                                          filename='roadwatch-logo.png', disposition='inline')
    return msg


def render_email(*, purpose=None, code=None, name=None, applicant_email=None, content='', logo_src=None):
    # All dynamic values are escaped. The actual OTP remains selectable text.
    esc = lambda x: escape(str(x or ''), quote=True)
    if purpose == 'register':
        label, title = 'ACCESS REQUEST / ADMIN REVIEW', 'Approve a new account'
        lead = 'A new applicant has requested access to RoadWatch. Review their details before authorizing registration.'
        code_label, expiry = 'REGISTRATION APPROVAL CODE', '15 minutes'
        action_title = 'Administrator action required'
        action = 'Share this code only with the approved applicant after confirming their identity and any agreed subscription arrangements. The applicant must enter it to activate their account.'
        details = f'''<tr><td style="padding:0 28px 18px;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#102c3b;border:1px solid #28505c;border-radius:12px;"><tr><td style="padding:15px 17px;color:#8db9c5;font-size:10px;font-weight:bold;letter-spacing:1.4px;">APPLICANT DETAILS</td></tr><tr><td style="padding:0 17px 5px;color:#eefaff;font-size:16px;font-weight:bold;overflow-wrap:anywhere;word-break:break-word;">{esc(name)}</td></tr><tr><td style="padding:0 17px 16px;color:#b9d4df;font-size:13px;overflow-wrap:anywhere;word-break:break-word;">{esc(applicant_email)}</td></tr></table></td></tr>'''
        note = 'If you do not approve this request, do not share the code. No account is activated by this email alone.'
    elif purpose == 'login':
        label, title = 'IDENTITY CHECK / SECURE SIGN-IN', 'Verify your sign-in'
        lead = 'A sign-in attempt was made with your RoadWatch account. Enter the one-time code below on the verification screen to continue.'
        code_label, expiry = 'ONE-TIME VERIFICATION CODE', '5 minutes'
        action_title = 'Keep your code private'
        action = 'Never share your sign-in code with anyone, including support staff. RoadWatch will not ask you to send it by email or chat.'
        details = ''
        note = 'If you did not request this sign-in, do not use or share this code. Consider changing your password if the attempt is unfamiliar.'
    else:
        label, title = 'SYSTEM / EMAIL CONFIGURATION', 'RoadWatch email service'
        lead = esc(content).replace('\n','<br>')
        details = ''; action_title = 'Configuration notice'; action = 'This is an automated system message.'; note = 'No verification code is required for this message.'
    brand = f'<img src="{esc(logo_src)}" width="90" height="90" alt="RoadWatch" style="display:block;width:90px;height:90px;border:0;border-radius:12px;" />' if logo_src else '<span style="color:#69e5d8;font-size:26px;font-weight:bold;">RW</span>'
    code_panel = ''
    if purpose in ('login','register'):
        code_panel = f'''<tr><td style="padding:0 28px 22px;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#102d3b" style="background-color:#102d3b;border:1px solid #3f9f9d;border-radius:14px;"><tr><td align="center" style="padding:20px 8px 7px;color:#9dd8d7;font-size:11px;font-weight:bold;letter-spacing:1.4px;">{code_label}</td></tr><tr><td align="center" style="padding:5px 4px 12px;color:#87f5e4;font-family:Consolas,'Courier New',monospace;font-size:42px;line-height:1.15;font-weight:bold;letter-spacing:5px;white-space:nowrap;">{esc(code)}</td></tr><tr><td align="center" style="padding:0 12px 19px;color:#c1dce4;font-size:13px;">Expires in <strong style="color:#ffffff;">{expiry}</strong> &nbsp;|&nbsp; Single use</td></tr></table></td></tr>'''
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title} | RoadWatch</title></head><body style="margin:0;padding:0;background-color:#07131f;font-family:Arial,Helvetica,sans-serif;color:#edf8ff;-webkit-text-size-adjust:100%;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#07131f" style="background-color:#07131f;"><tr><td align="center" style="padding:26px 10px;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background-color:#0c202e;border:1px solid #274653;border-radius:18px;overflow:hidden;">
<tr><td bgcolor="#63ded1" height="5" style="background-color:#63ded1;font-size:0;line-height:5px;">&nbsp;</td></tr>
<tr><td bgcolor="#0b2534" style="padding:22px 28px;background-color:#0b2534;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td width="106" valign="middle">{brand}</td><td valign="middle"><div style="color:#f5fbff;font-size:22px;font-weight:bold;letter-spacing:0.6px;">ROAD<span style="color:#67e0d5;">WATCH</span></div><div style="color:#a2bccb;font-size:10px;letter-spacing:1.4px;line-height:1.6;margin-top:5px;">ROAD INTELLIGENCE SYSTEM</div><div style="color:#74e5d8;font-size:10px;font-weight:bold;letter-spacing:1px;margin-top:9px;">SECURITY CENTER</div></td></tr></table></td></tr>
<tr><td style="padding:28px 28px 10px;color:#76e5d7;font-size:10px;letter-spacing:1.5px;font-weight:bold;">{label}</td></tr>
<tr><td style="padding:0 28px 12px;color:#f2f9ff;font-size:29px;line-height:1.18;font-weight:bold;">{title}</td></tr>
<tr><td style="padding:0 28px 24px;color:#bdd0dc;font-size:14px;line-height:1.65;">{lead}</td></tr>
{details}{code_panel}
<tr><td style="padding:0 28px 20px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#102633" style="background-color:#102633;border-left:3px solid #63ded1;border-radius:4px;"><tr><td style="padding:15px 16px;color:#edf8ff;font-size:13px;font-weight:bold;">{action_title}</td></tr><tr><td style="padding:0 16px 15px;color:#b6cdd9;font-size:13px;line-height:1.55;">{action}</td></tr></table></td></tr>
<tr><td style="padding:0 28px 25px;color:#a7bdca;font-size:12px;line-height:1.6;">{note}</td></tr>
<tr><td bgcolor="#091923" style="background-color:#091923;border-top:1px solid #26404e;padding:20px 28px;color:#91abb9;font-size:11px;line-height:1.65;"><strong style="color:#edf8ff;font-size:12px;">RoadWatch &nbsp;|&nbsp; Security &amp; Access</strong><br>Automated verification service. This message is generated by RoadWatch.<br><span style="color:#76d9d1;">Observe. Detect. Monitor.</span></td></tr>
</table></td></tr></table></body></html>'''
