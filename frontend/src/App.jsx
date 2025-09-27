import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import Finetuning from './Finetuning.jsx';
import FinetuningAxolotl from './FinetuningAxolotl.jsx';
import FinetuningResults from './FinetuningResults.jsx';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';


export default function App() {
  return (
    <Router>
      <div className="container">
        <header>
          <nav className="navbar navbar-expand-lg navbar-light bg-light">
            <div className="container-fluid">
              <Link className="navbar-brand" to="/">Finetuning Admin UI</Link>
              <div className="collapse navbar-collapse">
                <ul className="navbar-nav me-auto mb-2 mb-lg-0">
                  <li className="nav-item">
                    <Link className="nav-link" to="/finetuning-axolotl">Axolotl</Link>
                  </li>
                  <li className="nav-item">
                    <Link className="nav-link" to="/finetuning-results">Results</Link>
                  </li>
                </ul>
              </div>
            </div>
          </nav>
        </header>
        <main>
          <Routes>
            <Route path="/" element={<Finetuning />} />
            <Route path="/finetuning-axolotl" element={<FinetuningAxolotl />} />
            <Route path="/finetuning-results" element={<FinetuningResults />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}


