import React, { useState, useEffect } from "react";
import axios from "./helpers/axiosInstance.js";
import { Button, Card, Container, Row, Col, Collapse, Pagination } from "react-bootstrap";

const ResultTypes = {
  FINETUNING: "finetuning",
  INFERENCE: "inference",
  BOTH: "both",
};

const ResultCard = ({ result }) => {
  const [expanded, setExpanded] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  return (
    <Card className="mb-3">
      <Card.Body>
        <Row className="align-items-center">
          <Col xs={3}>
            <span className="fw-bold">Model:</span> {result.modelName}
          </Col>
          <Col xs={3}>
            <span className="fw-bold">Dataset:</span> {result.datasetName}
          </Col>
          <Col xs={3}>
            <span className="fw-bold">Type:</span> {result.type}
          </Col>
          <Col xs={2}>
            <Button 
              variant="link"
              onClick={() => setExpanded(!expanded)}
              className="p-0"
            >
              {expanded ? "▼" : "▶"}
            </Button>
          </Col>
          <Col xs={1}>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setDetailsOpen(true)}
            >
              View
            </Button>
          </Col>
        </Row>

        <Collapse in={expanded}>
          <div className="mt-3">
            <p><span className="fw-bold">Prompt Template:</span> {result.promptTemplate}</p>
            <p><span className="fw-bold">Runtime:</span> {result.runtime}</p>
            <p><span className="fw-bold">Status:</span> {result.status}</p>
          </div>
        </Collapse>
      </Card.Body>
    </Card>
  );
};

function FinetuningResults() {
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [results, setResults] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const resultsPerPage = 10;

  useEffect(() => {
    fetchResults();
  }, [page, selectedTypes]);

  const fetchResults = async () => {
    try {
      const response = await axios.get(`${process.env.REACT_APP_DATA_MASTER_BACK_END_DOMAIN}api/master-interface/fine-tuning-results`, {
        params: {
          page,
          limit: resultsPerPage,
          types: selectedTypes,
        },
      });
      setResults(response.data.results);
      setTotalPages(Math.ceil(response.data.total / resultsPerPage));
    } catch (error) {
      console.error("Error fetching results:", error);
    }
  };

  const toggleType = (type) => {
    setSelectedTypes((prev) => {
      if (prev.includes(type)) {
        return prev.filter((t) => t !== type);
      }
      return [...prev, type];
    });
    setPage(1);
  };

  const isTypeSelected = (type) => selectedTypes.includes(type);

  return (
    <Container fluid className="px-4">
      <div className="d-flex justify-content-center mb-4">
        <div className="btn-group">
          {Object.values(ResultTypes).map((type) => (
            <Button
              key={type}
              variant={isTypeSelected(type) ? "primary" : "outline-primary"}
              onClick={() => toggleType(type)}
              className="text-capitalize"
            >
              {type}
            </Button>
          ))}
        </div>
      </div>

      <div className="mb-3">
        {results.map((result) => (
          <ResultCard key={result.id} result={result} />
        ))}
      </div>

      <div className="d-flex justify-content-center mt-4">
        <Pagination>
          {[...Array(totalPages)].map((_, idx) => (
            <Pagination.Item
              key={idx + 1}
              active={idx + 1 === page}
              onClick={() => setPage(idx + 1)}
            >
              {idx + 1}
            </Pagination.Item>
          ))}
        </Pagination>
      </div>
    </Container>
  );
}

export default FinetuningResults;
