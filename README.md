# ⚡ ServiceFlow – Service Usage Analytics Dashboard

A full-stack Service Usage Analytics Dashboard built using Python, Django, Django REST Framework, PostgreSQL, HTML, CSS, and JavaScript.

This project helps monitor service performance, analyze API requests, and visualize usage statistics through an interactive dashboard.

## 🚀 Features

- Interactive analytics dashboard
- Total requests monitoring
- Successful and failed requests tracking
- Success rate calculation
- Daily request activity chart
- Request status doughnut chart
- Service-wise filtering
- Date range filtering
- Recent usage records
- Performance alerts
- REST API integration
- Responsive user interface

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| Python | Backend programming |
| Django | Web framework |
| Django REST Framework | REST API |
| PostgreSQL | Database |
| HTML5 | Structure |
| CSS3 | Styling |
| JavaScript | Dashboard functionality |
| Chart.js | Data visualization |

## 📊 Dashboard Statistics

The dashboard displays:

- Total Requests
- Successful Requests
- Failed Requests
- Success Rate
- Service Usage Activity

## 🔗 API Endpoint

```text
GET /api/usage/
```

The API provides service usage records in JSON format.

## ⚙️ Installation

Clone the repository:

```bash
git clone https://github.com/vishalnagar566-collab/serviceflow-analytics-dashboard.git
```

Open the project folder:

```bash
cd serviceflow-analytics-dashboard
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate it on Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure your PostgreSQL database and create a `.env` file using the variables described in your local configuration.

Run migrations:

```bash
python manage.py migrate
```

Start the development server:

```bash
python manage.py runserver
```

Open:

```text
http://127.0.0.1:8000/
```

## 🔐 Security

- Database credentials are stored in environment variables.
- `.env` is excluded from Git.
- Virtual environment files are excluded from Git.

## 👨‍💻 Developer

**Vishal Nagar**

Full Stack Developer

GitHub: [@vishalnagar566-collab](https://github.com/vishalnagar566-collab)

---

⭐ If you find this project useful, consider giving it a star!
