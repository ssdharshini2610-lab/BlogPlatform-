# The Daily Page – Blog Platform with Comments

A modern and responsive blog platform where users can create, explore, edit and delete blog posts, as well as interact through comments.

## 🌐 Live Demo

- **Frontend:** https://blog-platform-topaz-ten.vercel.app
- **Backend API:** https://blogplatform-backend-oo8e.onrender.com/api/health
- **GitHub Repository:** https://github.com/ssdharshini2610-lab/BlogPlatform-

## ✨ Features

- User registration and login
- Secure authentication using JWT
- Create and publish blog posts
- Edit and delete personal posts
- Add comments to blog posts
- Browse stories by category
- Responsive user interface
- Persistent database storage

## 🛠️ Technologies Used

**Frontend**
- React.js
- Vite
- JavaScript
- CSS

**Backend**
- Python
- Flask
- REST API
- Flask-JWT-Extended

**Database**
- Neon PostgreSQL

**Deployment**
- Vercel – Frontend
- Render – Backend
- GitHub – Version Control

## 📂 Project Structure

```text
BlogPlatform/
│
├── frontend/
│   ├── App.jsx
│   ├── package.json
│   └── ...
│
├── backend/
│   ├── app.py
│   ├── requirements.txt
│   ├── migrate_data.py
│   └── ...
│
└── README.md
```

## ⚙️ How to Run Locally

### 1. Clone the repository

```bash
git clone https://github.com/ssdharshini2610-lab/BlogPlatform-.git
cd BlogPlatform-
```

### 2. Start the backend

```bash
cd backend
python -m venv venv
```

Activate the virtual environment on Windows:

```powershell
.\venv\Scripts\Activate
```

Install dependencies:

```bash
python -m pip install -r requirements.txt
```

Configure your environment variables in a `.env` file, including your database URL and JWT secret.

Start the backend:

```bash
python app.py
```

### 3. Start the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL displayed in the terminal.

## 🎯 Project Objective

The objective of this project is to develop a full-stack blogging platform that allows users to share ideas, publish articles and communicate through comments.

## 👩‍💻 Developer

**Dharshini S S**

B.Tech – Artificial Intelligence and Data Science

V.S.B. Engineering College, Karur

GitHub: https://github.com/ssdharshini2610-lab

LinkedIn: https://linkedin.com/in/dharshini-s-s-46634238b/

---

*Developed as part of an internship project – Blog Platform with Comments.*
