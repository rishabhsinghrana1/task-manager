

# ⚙️ Backend Setup (Local)

## 1️⃣ Navigate to backend

```bash
cd backend
```

## 2️⃣ Create virtual environment

```bash
python3 -m venv venv
source venv/bin/activate
```

## 3️⃣ Install dependencies

```bash
pip install -r requirements.txt
```

## 4️⃣ Run backend

```bash
uvicorn app.main:app --reload --port 8003
```

👉 Backend will run on:

```
http://localhost:8003
```

---

# 🎨 Frontend Setup (Local)

## 1️⃣ Navigate to frontend

```bash
cd frontend
```

## 2️⃣ Install dependencies

```bash
npm install
```

## 3️⃣ Run frontend

```bash
npm run dev
```

👉 Frontend will run on:

```
http://localhost:5173
```

---

# 🐳 Run with Docker (Recommended)

## 1️⃣ Run project

```bash
docker-compose up --build
```

---

## ⚠️ If port already in use

Run:

```bash
fuser -k 8000/tcp
```

OR change port in `docker-compose.yml`:

```yaml
ports:
  - "8005:8000"
```

---

## 🌐 Access URLs

| Service  | URL                   |
| -------- | --------------------- |
| Frontend | http://localhost:3000 |
| Backend  | http://localhost:8003 |

