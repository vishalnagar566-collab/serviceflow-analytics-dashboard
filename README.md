# ⚡ ServiceFlow – Service Usage Analytics Dashboard

A full-stack, Dockerized Service Usage Analytics Dashboard built with Python, Django, Django REST Framework, PostgreSQL, and JavaScript.

ServiceFlow helps monitor service performance, analyze API request statistics, identify failures, and visualize usage trends through an interactive analytics dashboard.

## 🚀 Features

- Interactive analytics dashboard
- Total, successful, and failed request monitoring
- Dynamic success rate calculation
- Daily request activity chart
- Request status doughnut chart
- Service-wise filtering
- Date range filtering with validation
- Search functionality
- Record sorting
- Pagination with configurable page size
- CSV data export
- Performance alerts
- REST API integration
- Responsive user interface
- Docker-based deployment
- Persistent PostgreSQL database storage

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| Python | Backend programming |
| Django | Web framework |
| Django REST Framework | REST API development |
| PostgreSQL | Relational database |
| HTML5 | Web page structure |
| CSS3 | Responsive styling |
| JavaScript | Interactive dashboard functionality |
| Chart.js | Data visualization |
| Docker | Application containerization |
| Docker Compose | Multi-container orchestration |
| Gunicorn | WSGI application server |
| WhiteNoise | Static file serving |
| Git & GitHub | Version control |

## 📊 Dashboard Statistics

The dashboard provides real-time calculations based on stored service usage records:

- Total Requests
- Successful Requests
- Failed Requests
- Success Rate
- Daily Request Activity
- Service-wise Usage Statistics
- Request Status Distribution
- Performance Alerts

### Sample Dataset Results

| Metric | Value |
|---|---:|
| Total Records | 240 |
| Total Requests | 1,283,697 |
| Successful Requests | 1,243,834 |
| Failed Requests | 39,863 |
| Success Rate | 96.89% |
| Monitored Services | 8 |

*These statistics represent the dataset used during local development and testing.*

## 🏗️ System Architecture

```text
Client Browser
      |
      v
Interactive Dashboard
HTML / CSS / JavaScript / Chart.js
      |
      v
Gunicorn WSGI Server
      |
      v
Django + Django REST Framework
      |
      v
PostgreSQL Database
      |
      v
Persistent Docker Volume
```

The application and database run in separate Docker containers managed using Docker Compose.

## 📁 Project Structure

```text
serviceflow-analytics-dashboard/
├── analytics/
│   ├── migrations/
│   ├── static/
│   ├── templates/
│   ├── admin.py
│   ├── models.py
│   ├── serializers.py
│   ├── tests.py
│   ├── urls.py
│   └── views.py
├── config/
│   ├── settings.py
│   ├── urls.py
│   ├── asgi.py
│   └── wsgi.py
├── .dockerignore
├── .gitignore
├── Dockerfile
├── compose.yaml
├── manage.py
├── requirements.txt
└── README.md
```

## 🔗 REST API Endpoint

```http
GET /api/usage/
```

The API provides service usage records in JSON format for dashboard analytics and data processing.

## 🐳 Installation Using Docker (Recommended)

### Prerequisites

- Git
- Docker
- Docker Compose

### 1. Clone the repository

```bash
git clone https://github.com/vishalnagar566-collab/serviceflow-analytics-dashboard.git
cd serviceflow-analytics-dashboard
```

### 2. Configure environment variables

Create a `.env` file in the project root directory:

```env
DJANGO_SECRET_KEY=your-generated-secret-key
DEBUG=False
ALLOWED_HOSTS=localhost,127.0.0.1

DB_NAME=serviceflow_db
DB_USER=serviceflow_user
DB_PASSWORD=your-secure-password
DB_HOST=db
DB_PORT=5432
```

Replace the example credentials with your own secure values.

### 3. Build and start the containers

```bash
docker compose up -d --build
```

### 4. Run database migrations

```bash
docker compose exec web python manage.py migrate
```

### 5. Open the dashboard

```text
http://localhost:8000/
```

A fresh installation starts with an empty database. Service usage records must be added before analytics statistics are displayed.

### Useful Docker Commands

Check container status:

```bash
docker compose ps
```

View application logs:

```bash
docker compose logs -f web
```

Restart the application:

```bash
docker compose restart
```

Stop the containers:

```bash
docker compose down
```

PostgreSQL data is preserved using a named Docker volume.

## ⚙️ Manual Installation

### 1. Clone the repository

```bash
git clone https://github.com/vishalnagar566-collab/serviceflow-analytics-dashboard.git
cd serviceflow-analytics-dashboard
```

### 2. Create a virtual environment

```bash
python -m venv venv
```

Activate on Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Activate on Linux or macOS:

```bash
source venv/bin/activate
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure PostgreSQL

Create a PostgreSQL database and configure the `.env` file with your database credentials.

For a locally installed PostgreSQL server, use:

```env
DB_HOST=localhost
DB_PORT=5432
DEBUG=True
```

Include the remaining environment variables described in the Docker installation section.

### 5. Run migrations

```bash
python manage.py migrate
```

### 6. Start the development server

```bash
python manage.py runserver
```

Open:

```text
http://127.0.0.1:8000/
```

## 🧪 Testing

Run Django tests using Docker:

```bash
docker compose exec web python manage.py test
```

Or using the local Python environment:

```bash
python manage.py test
```

Dashboard functionality tested during development includes:

- Service filtering
- Date range filtering
- Invalid date range validation
- Search functionality
- Sorting
- Pagination
- CSV export
- Database persistence
- Docker container startup
- Static file serving

## 🔐 Security and Configuration

- Sensitive credentials managed through environment variables.
- Django secret key stored outside source code.
- `.env` files excluded from Git.
- Local service usage export excluded from Git.
- Virtual environment files excluded from Git.
- Configurable allowed hosts.
- Debug mode configurable through environment variables.
- Gunicorn application server.
- WhiteNoise static file management.
- PostgreSQL database isolated within the Docker network.

## ☁️ Deployment

The application is containerized using Docker and configured with Gunicorn and WhiteNoise for production-oriented deployment.

| Component | Status |
|---|---|
| Application Development | Completed |
| Dashboard Testing | Completed |
| Docker Containerization | Completed |
| PostgreSQL Integration | Completed |
| Database Persistence | Completed |
| GitHub Integration | Completed |
| AWS Cloud Deployment | Planned |
| HTTPS Configuration | Planned |

## 🔗 Project Links

**Source Code:**  
https://github.com/vishalnagar566-collab/serviceflow-analytics-dashboard

**Live Demo:**  
Coming soon — AWS deployment planned.

## 👨‍💻 Developer

**Vishal Nagar**

Full Stack Developer

GitHub: [@vishalnagar566-collab](https://github.com/vishalnagar566-collab)

---

⭐ If you find this project useful, consider giving it a star!
