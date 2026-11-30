\# RoadWatch

\### Pothole Detection Using Mobile Dashcam Imagery with a Web-Based Monitoring System



\*\*Database Systems — Final Project\*\*



\*\*Caraga State University – Cabadbaran Campus\*\*  

\*\*BSIT 3A – SEMQ3\*\*  

\*\*Academic Year 2026–2027 | First Semester\*\*



\---



\## Project Overview



RoadWatch is an AI-powered road monitoring system designed to detect, record, and monitor potholes using mobile camera imagery and a centralized web-based monitoring dashboard.



The system integrates the \*\*YOLO (You Only Look Once)\*\* object detection algorithm, GPS location tracking, a Flutter mobile application, a FastAPI backend, and a PostgreSQL database.



RoadWatch aims to improve the documentation and monitoring of road damage by automating pothole identification and organizing detection records for easier review and analysis.



\## Project Objectives



The project aims to:



1\. Develop a mobile application capable of identifying potholes using artificial intelligence.

2\. Record pothole detection details, including confidence scores, GPS coordinates, and timestamps.

3\. Implement a centralized PostgreSQL database for storing and managing detection records.

4\. Develop a web-based dashboard for monitoring pothole locations and detection information.

5\. Support offline detection recording and synchronization when backend connectivity becomes available.

6\. Implement database operations, authentication, and record management.



\## System Features



\### 1. Mobile Application

\- AI-powered pothole detection using YOLO and ONNX Runtime.

\- Camera-based road monitoring.

\- GPS location tracking.

\- Detection confidence scores.

\- Offline detection queue.

\- Synchronization with the backend.

\- Installable Android APK.



\### 2. Web-Based Monitoring Dashboard

\- Home and system introduction.

\- Mobile application showcase and download.

\- YOLO image detection interface.

\- Monitoring overview and statistics.

\- Interactive pothole location map.

\- Detection records management.

\- Analytics and reporting.

\- Synchronization monitoring.

\- Activity and audit records.

\- System settings and administration.



\### 3. Database Management

\- PostgreSQL relational database.

\- Detection record storage and retrieval.

\- Create, Read, Update, and Delete (CRUD) operations.

\- Primary and foreign key relationships.

\- User authentication and session management.

\- Record status management and audit history.

\- Data validation through the backend API.



\## Technologies Used



| Technology | Purpose |

|---|---|

| Flutter / Dart | Android mobile application |

| YOLO | Pothole detection |

| ONNX Runtime | Mobile AI model inference |

| Python | Backend programming |

| FastAPI | REST API development |

| SQLAlchemy | Database operations and ORM |

| PostgreSQL 17 | Relational database |

| pgAdmin 4 | Database administration |

| HTML | Web page structure |

| CSS | Interface styling |

| JavaScript | Dashboard functionality |

| Git and GitHub | Source code management and collaboration |



\## System Architecture



RoadWatch follows a client-server architecture.



\*\*Mobile Application → FastAPI Backend → PostgreSQL Database → Web Monitoring Dashboard\*\*



The process works as follows:



1\. The mobile application captures road imagery through the device camera.

2\. The YOLO model processes the imagery to identify potential potholes.

3\. Detection information is associated with GPS coordinates, timestamps, and confidence scores.

4\. The mobile application sends detection information to the FastAPI backend.

5\. FastAPI validates and processes the received information.

6\. SQLAlchemy performs the necessary database operations.

7\. PostgreSQL stores the detection records.

8\. The web dashboard retrieves the records through the backend API.

9\. Administrators can review pothole locations, manage records, and analyze the collected information.



When the backend is unavailable, supported mobile detection records can be queued locally and synchronized once connectivity is restored.



\## Database Design



\*\*Database Name:\*\* `roadwatch\_db`  

\*\*Database Management System:\*\* PostgreSQL 17



The database contains five principal tables:



| Table Name | Description |

|---|---|

| `detections` | Stores pothole detection information |

| `rw\_accounts` | Stores user account information |

| `rw\_auth\_sessions` | Manages authentication sessions |

| `rw\_auth\_codes` | Manages authentication and verification codes |

| `rw\_detection\_audit` | Records detection-related activities and changes |



\### Example Detection Information



The system records information such as:



\- Detection ID

\- Damage type

\- Confidence score

\- Latitude

\- Longitude

\- Detection timestamp

\- Client detection identifier

\- Review status and audit information



\### Basic Database Operations



RoadWatch implements the following CRUD operations:



\- \*\*CREATE:\*\* Insert new pothole detection records.

\- \*\*READ:\*\* Retrieve stored detection information.

\- \*\*UPDATE:\*\* Modify authorized detection review information.

\- \*\*DELETE:\*\* Perform authorized soft deletion of detection records.



The database uses relational constraints to support data integrity, while the backend handles application logic and database transactions.



\## Project Structure



```text

RoadWatch\_Project/

│

├── api/

│   └── FastAPI backend and database services

│

├── dashboard/

│   └── Web-based monitoring dashboard

│

├── mobile/

│   └── Flutter Android application

│

├── ml/

│   └── Machine learning models and related files

│

└── README.md

```



The repository includes source code and project resources. Local credentials, generated build files, and private configuration should not be published.



\## Installation and Setup



\### Prerequisites



Install the following development tools:



\- Python

\- Flutter SDK

\- Android SDK

\- PostgreSQL

\- Git

\- Visual Studio Code or another compatible development environment



\### 1. Clone the Repository



```bash

git clone https://github.com/cyrill2026/RoadWatch\_Project.git

cd RoadWatch\_Project

```



\### 2. Configure the Database



1\. Install and start PostgreSQL.

2\. Create a database named `roadwatch\_db`.

3\. Configure the database connection settings required by the FastAPI backend.

4\. Apply the necessary database schema or initialization procedure.



Use your own local environment configuration. Do not commit database passwords or authentication credentials to GitHub.



\### 3. Run the Backend



Open a terminal inside the `api` directory, activate your Python virtual environment, and install the project's required dependencies.



Start the FastAPI backend using the provided `run\_roadwatch.py` script.



\### 4. Run the Web Dashboard



Open a terminal inside the `dashboard` directory and execute:



```bash

python -m http.server 8080

```



Open the dashboard in a browser:



`http://localhost:8080`



The backend must be running for database-dependent features to work.



\### 5. Run the Mobile Application



Navigate to the Flutter project:



```bash

cd mobile

flutter pub get

flutter run

```



To build an installable Android application:



```bash

flutter build apk --release

```



The APK is generated in the Flutter project's build output directory.



\## Android Application Download



The RoadWatch Android application is available for installation through Google Drive.



\*\*Download RoadWatch APK:\*\*



https://drive.google.com/file/d/1Uqab3jTI6KGehH\_ncYnGiZqx8QHTP0Xm/view?usp=sharing



\*\*Installation:\*\*



1\. Download the APK using an Android device.

2\. Open the downloaded APK.

3\. Allow installation from the trusted source if prompted.

4\. Install and launch RoadWatch.

5\. Grant the required camera and location permissions.



\*\*Note:\*\* The Android application requires access to the configured FastAPI backend for online database synchronization. Local detection features depend on the installed model and application configuration.



\## Project Developers



This project was developed by the following Bachelor of Science in Information Technology students:



| Name | Project |

|---|---|

| RJ Cyrill Jirc L. Monzon | RoadWatch |

| Mae D. Pelipas | RoadWatch |

| Katrice B. Anunciado | RoadWatch |



\*\*Institution:\*\* Caraga State University – Cabadbaran Campus



\### Project Collaboration



GitHub is used for source code management, version control, and collaborative development.



Each member is expected to contribute actual project work through their respective GitHub accounts. Contributions may include implementation, debugging, testing, database development, interface improvements, and documentation.



Individual contributions can be verified through the repository's commit history and contributor activity.



\## System Scope and Limitations



\- RoadWatch focuses on \*\*pothole detection\*\*.

\- AI detections depend on the performance of the trained YOLO model.

\- GPS accuracy depends on the mobile device and environmental conditions.

\- Online synchronization requires a reachable backend.

\- The monitoring dashboard depends on the FastAPI and PostgreSQL services.

\- RoadWatch provides detection and monitoring information; it does not automatically repair road damage.



\## Academic Purpose



RoadWatch was developed as an academic project for the Database Systems course.



The project demonstrates the integration of mobile development, artificial intelligence, REST APIs, relational database management, web development, and collaborative software engineering.



The system is intended for educational, research, and demonstration purposes.



\---



\*\*RoadWatch — Detecting potholes through AI-powered mobile technology and centralized road monitoring.\*\*

