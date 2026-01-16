
/**
 * UiTM Samarahan NR Portal - Backend Server
 * To run this: 
 * 1. Install Node.js
 * 2. Run: npm install express cors body-parser
 * 3. Run: node server.js
 */

const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// In-memory Database (In a real app, use MongoDB, PostgreSQL, etc.)
let users = [];
let applications = [];
let feedback = [];

// Helper to find student in master list
const STUDENT_MASTER_DB = [
  { id: "2024441674", name: "AFFIE HAFIZAN KHAN BIN ALIJAN KHAN" },
  { id: "2024442374", name: "AMIRA SYAHAIREEN BINTI SAHDAN" },
  { id: "2024267258", name: "ANDRYSHA NYCHELLE ANAK ANDREW" },
  { id: "2024427454", name: "ARSYAD ZULHUSMI BIN KADAI" },
  { id: "2024298694", name: "BIJANI ANAK BAKAR" },
  { id: "2024436676", name: "CASYLVIA ANN ANAK ARMSTRONG" },
  { id: "2024436998", name: "DEAN DE DVINE JITEK" },
  { id: "2024206888", name: "DELLIA SUNGGAU ANAK DONNY" },
  { id: "2024670846", name: "EDIANA ANAK KAMIL" },
  { id: "2024223492", name: "ESTER AWANG" },
  { id: "2024288588", name: "FERGUSON QIUN ANAK LUTA" },
  { id: "2024212352", name: "HANIS YASMIN BINTI HARDYNORHAN" },
  { id: "2024419286", name: "HASNA NAZIRA BINTI AHMAD ROSALLAN" },
  { id: "2024204868", name: "HAZEL ANAK RITCHIE" },
  { id: "2024229294", name: "JAYCARLSON WILSON" },
  { id: "2024299304", name: "LORIA MANYIE ANAK NAWONG" },
  { id: "2024206946", name: "LUQMAN NURHAKIM OMARSHARIFF" },
  { id: "2024419516", name: "MOHAMAD ZAINORAZIEM BIN ZAINAL" },
  { id: "2024436008", name: "MOHAMMAD SYAHRIL AZLIE" },
  { id: "2024681454", name: "MOHD AMIRUL HAFIZ BIN ILAH" },
  { id: "2024282012", name: "MUHAMAD HAZIM AKMAL BIN JAMAN" },
  { id: "2024411696", name: "MUHAMMAD AFIQ HAIQAL BIN MOHD ROSDI" },
  { id: "2024645246", name: "NA'IM ANIQ BIN BASRI" },
  { id: "2024299084", name: "NUR AYUNI BINTI SEPAWI" },
  { id: "2024244202", name: "NUR QAMARINA BINTI UZILA" },
  { id: "2024200648", name: "NUR SYAZA ADRIANA BINTI HASMAN" },
  { id: "2024427272", name: "NURFARAH AININ SOFIYA BINTI MAJELAN" },
  { id: "2024207026", name: "NURUL FARAHANA BINTI ABDULLAH" },
  { id: "2024223252", name: "NURUL FATIHAH" },
  { id: "2024433328", name: "REBECCA RUDANG ANAK TIMOTHY" },
  { id: "2024604928", name: "REUBEN JAMES DEALWIS" },
  { id: "2024236022", name: "SITI ZAHIDAH BINTI MOHD RONIE" },
  { id: "2024696532", name: "WAHDANIA AYUMIE ANATASYA" }
];

// Routes
app.post('/api/signup', (req, res) => {
  const { studentId, name, faculty, phone, role } = req.body;
  const master = STUDENT_MASTER_DB.find(s => s.id === studentId);
  
  if (!master && role !== 'staff') {
    return res.status(403).json({ message: "Student ID not found in master records." });
  }

  const existing = users.find(u => u.studentId === studentId);
  if (existing) {
    return res.status(400).json({ message: "User already registered." });
  }

  const newUser = { id: studentId, studentId, name: master ? master.name : name, faculty, phone, role: role || 'student' };
  users.push(newUser);
  res.status(201).json(newUser);
});

app.post('/api/login', (req, res) => {
  const { studentId, password, role } = req.body;
  
  // Real apps would check hash passwords here
  const user = users.find(u => u.studentId === studentId && u.role === role);
  
  if (!user && role === 'staff' && (studentId.startsWith('ST') || studentId.startsWith('PB'))) {
      const staffUser = { id: studentId, studentId, name: 'Staff Member', role: 'staff', faculty: 'Security' };
      users.push(staffUser);
      return res.json(staffUser);
  }

  if (!user) {
    return res.status(401).json({ message: "Invalid credentials or user not registered." });
  }

  res.json(user);
});

app.get('/api/applications', (req, res) => {
  res.json(applications);
});

app.post('/api/applications', (req, res) => {
  const app = { ...req.body, id: `NR-${Date.now()}`, submissionDate: new Date().toISOString() };
  applications.push(app);
  res.status(201).json(app);
});

app.put('/api/applications/:id', (req, res) => {
  const { status } = req.body;
  const index = applications.findIndex(a => a.id === req.params.id);
  if (index !== -1) {
    applications[index].status = status;
    return res.json(applications[index]);
  }
  res.status(404).json({ message: "Application not found" });
});

app.post('/api/feedback', (req, res) => {
  feedback.push(req.body);
  res.status(201).json({ message: "Feedback saved" });
});

app.listen(PORT, () => {
  console.log(`UiTM NR Server running on http://localhost:${PORT}`);
});
