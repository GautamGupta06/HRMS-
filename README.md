```markdown
Step 1: Clone the Repository
Open your terminal, navigate to the folder where you want this project to live, and run:

bash
git clone [https://github.com/GautamGupta06/hrms.git](https://github.com/GautamGupta06/hrms.git)
cd hrms

```

## Step 2: Install All Dependencies

This project uses a root, backend, and frontend `package.json`. You must install dependencies for all three. Run these commands one by one from the root `hrms` folder:

```bash
npm install
cd backend && npm install
cd ../frontend && npm install
cd ..

```

## Step 3: Configure Backend Environment

The backend requires specific environment variables to connect to the database and secure the application.

1. Navigate into the `backend` folder.
2. Create a file named exactly `.env`.
3. Paste the following configuration into the file:

```env
PORT=5000
JWT_SECRET=HRMS_SUPER_SECRET_KEY@_123

# Database Connection (Replace with your Atlas string if using Cloud)
MONGO_URI=mongodb+srv://yashmore9070_db_user:hrmsproject@cluster0.2piuu3o.mongodb.net/hrms

```

## Step 4: Start MongoDB (Crucial!)

The backend will crash immediately if it cannot connect to the database.

* **Windows:** Open "Services" from your start menu, find "MongoDB Server", and ensure its status is "Running".
* **Mac:** Open a new terminal window and run `brew services start mongodb-community`.

## Step 5: Run the Application

Make sure your terminal is back in the root `hrms` folder. Run the development script to start both the React frontend and Express backend simultaneously:

```bash
npm run dev

```

### 📍 Access the App:

* **Frontend UI:** [http://localhost:5173](https://www.google.com/search?q=http://localhost:5173)
* **Backend API:** [http://localhost:5000](https://www.google.com/search?q=http://localhost:5000)

---

## 🐛 Common Troubleshooting

* **MongoDB Connection Error/Timeout:** Double-check that your MongoDB service is actively running on your machine. If using Atlas, ensure your current IP address is whitelisted in your Atlas network settings.
* **Port Already in Use:** If the terminal says port 5000 or 5173 is in use, you need to kill the process.
* *Windows:* Open Task Manager and end Node.js tasks.
* *Mac:* Run `npx kill-port 5000` or `npx kill-port 5173`.



```

```
