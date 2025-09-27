
const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const cors = require('cors');
const masterInterfaceRoutes = require('./routes/masterInterface');

const app = express();

// Connect to database
require('./database');

app.use(bodyParser.json());
app.use(cors());

// Routes
app.use('/api/master-interface', masterInterfaceRoutes);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
