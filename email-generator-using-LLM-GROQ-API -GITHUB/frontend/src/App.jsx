
import React, { useState } from "react";
import "./App.css";

function App() {
  // Store user prompt and generated email
  const [prompt, setPrompt] = useState("");
  const [email, setEmail] = useState("");

  // Loading state
  const [loading, setLoading] = useState(false);

  // Error message
  const [error, setError] = useState("");

  // =====================================
  // GENERATE EMAIL USING BACKEND API
  // =====================================

  const generateEmail = async () => {
    // Validate prompt
    if (!prompt.trim()) {
      alert("Please enter your email prompt!");
      return;
    }

    setLoading(true);
    setEmail("");
    setError("");

    try {
      // Send prompt to Node.js backend
      const response = await fetch(
        "http://localhost:8000/api/generate-email",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            prompt: prompt.trim(),
          }),
        }
      );

      // Get backend response
      const data = await response.json();

      // Handle API errors
      if (!response.ok) {
        throw new Error(
          data.error || "Failed to generate email"
        );
      }

      // Display generated email
      setEmail(data.email);

    } catch (err) {
      console.error("Email generation error:", err);

      setError(
        err.message || "Something went wrong. Please try again."
      );

    } finally {
      setLoading(false);
    }
  };


  // =====================================
  // COPY GENERATED EMAIL
  // =====================================

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email);

      alert("Email copied successfully!");

    } catch (err) {
      console.error("Copy error:", err);
      alert("Unable to copy email.");
    }
  };


  // =====================================
  // CLEAR PROMPT AND EMAIL
  // =====================================

  const clearAll = () => {
    setPrompt("");
    setEmail("");
    setError("");
  };


  // =====================================
  // JSX
  // =====================================

  return (
    <div className="app-container">

      {/* Header */}

      <header className="app-header">

        <div className="logo-icon">
          ✉
        </div>

        <h1>AI Email Generator</h1>

        <p>
          Generate professional emails instantly with the power of AI.
        </p>

      </header>


      {/* Main Generator Container */}

      <main className="generator-container">


        {/* LEFT SECTION - PROMPT */}

        <section className="prompt-section">

          <label htmlFor="prompt">
            Your Prompt
          </label>

          <textarea
            id="prompt"
            placeholder="E.g. Write an email to my manager asking for 2 days of sick leave..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={loading}
          />


          {/* Generate Button */}

          <button
            className="generate-btn"
            onClick={generateEmail}
            disabled={loading}
          >

            {loading
              ? "Generating..."
              : "Generate Email"}

          </button>


          {/* Clear Button */}

          <button
            className="clear-btn"
            onClick={clearAll}
            disabled={loading}
          >
            Clear
          </button>

        </section>


        {/* RIGHT SECTION - GENERATED EMAIL */}

        <section className="email-section">

          <div className="email-heading">

            <label>Email</label>

            {email && (
              <button
                className="copy-btn"
                onClick={copyEmail}
              >
                Copy Email
              </button>
            )}

          </div>


          {/* Email Output */}

          <div className="email-output">


            {/* Loading State */}

            {loading ? (

              <div className="loading-message">

                <div className="loader"></div>

                <p>
                  Generating your email...
                </p>

              </div>


            ) : error ? (

              /* Error State */

              <div className="empty-state">

                <div className="empty-icon">
                  ⚠
                </div>

                <h3>
                  Unable to generate email
                </h3>

                <p>
                  {error}
                </p>

              </div>


            ) : email ? (

              /* Generated Email */

              <pre>
                {email}
              </pre>


            ) : (

              /* Initial Empty State */

              <div className="empty-state">

                <div className="empty-icon">
                  ✉
                </div>

                <h3>
                  Your email will appear here
                </h3>

                <p>
                  Enter your prompt and click Generate Email
                  to create your professional email.
                </p>

              </div>

            )}

          </div>

        </section>

      </main>


      {/* Footer */}

      <footer className="app-footer">

        <p>
          AI Email Generator | Powered by Artificial Intelligence
        </p>

      </footer>

    </div>
  );
}

export default App;
