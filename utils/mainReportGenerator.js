
const fs = require('fs');
const path = require('path');

const Logger = require('./logger');

class ReportGenerator {
  static generateReport(jsonFile, outputDir) {
    try {
      if (!fs.existsSync(jsonFile)) {
        Logger.warn(`Cucumber JSON report not found: ${jsonFile}`);
        return false;
      }

      const reportData = JSON.parse(
        fs.readFileSync(jsonFile, 'utf8')
      );

      const features = Array.isArray(reportData) ? reportData : [];

      let passed = 0;
      let failed = 0;
      let skipped = 0;
      let pending = 0;

      const featureHtml = features.map(feature => {
        const scenarios = (feature.elements || []).map(scenario => {
          const steps = scenario.steps || [];

          const failedStep = steps.find(step =>
            step.result?.status === 'failed'
          );

          const statuses = steps.map(step => step.result?.status);

          let status = 'PASSED';

          if (failedStep) {
            status = 'FAILED';
            failed++;
          } else if (statuses.includes('pending') ||
                     statuses.includes('undefined')) {
            status = 'PENDING';
            pending++;
          } else if (statuses.every(s => s === 'skipped')) {
            status = 'SKIPPED';
            skipped++;
          } else {
            passed++;
          }

          const stepsHtml = steps.map(step => {
            const stepStatus = step.result?.status || 'unknown';
            const error = step.result?.error_message || '';

            return `
              <div class="step">
                <span>${this.escapeHtml(step.keyword || '')}</span>
                ${this.escapeHtml(step.name || '')}
                <strong>${this.escapeHtml(stepStatus)}</strong>
                ${error ? `<pre>${this.escapeHtml(error)}</pre>` : ''}
              </div>
            `;
          }).join('');

          return `
            <section class="scenario">
              <h3>${this.escapeHtml(scenario.name || 'Unnamed scenario')}</h3>
              <span class="status ${status.toLowerCase()}">${status}</span>
              <div class="steps">${stepsHtml}</div>
            </section>
          `;
        }).join('');

        return `
          <section class="feature">
            <h2>${this.escapeHtml(feature.name || 'Unnamed feature')}</h2>
            ${scenarios}
          </section>
        `;
      }).join('');

      const total = passed + failed + skipped + pending;

      const html = `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Automation Execution Report</title>
<style>
body {
  font-family: Arial, sans-serif;
  margin: 25px;
  background: #f5f6fa;
  color: #222;
}
h1 { color: #222; }
.summary {
  display: flex;
  flex-wrap: wrap;
  gap: 15px;
  margin: 20px 0;
}
.card {
  background: white;
  padding: 18px;
  border-radius: 8px;
  min-width: 110px;
  box-shadow: 0 2px 5px #ddd;
}
.card strong {
  display: block;
  font-size: 25px;
  margin-top: 8px;
}
.feature, .scenario {
  background: white;
  padding: 18px;
  margin: 15px 0;
  border-radius: 8px;
}
.status {
  font-weight: bold;
  padding: 5px 10px;
  border-radius: 4px;
}
.passed { color: #16803c; }
.failed { color: #d1242f; }
.skipped { color: #777; }
.pending { color: #b7791f; }
.step {
  padding: 10px;
  border-bottom: 1px solid #eee;
}
.step strong { float: right; }
pre {
  white-space: pre-wrap;
  color: #c00;
  background: #fff2f2;
  padding: 10px;
}
</style>
</head>
<body>
<h1>Automation Execution Report</h1>
<p>Generated: ${new Date().toLocaleString('en-IN')}</p>

<div class="summary">
  <div class="card">Total<strong>${total}</strong></div>
  <div class="card">Passed<strong>${passed}</strong></div>
  <div class="card">Failed<strong>${failed}</strong></div>
  <div class="card">Skipped<strong>${skipped}</strong></div>
  <div class="card">Pending<strong>${pending}</strong></div>
</div>

${featureHtml}

</body>
</html>`;

      fs.mkdirSync(outputDir, { recursive: true });

      const htmlPath = path.join(outputDir, 'index.html');

      fs.writeFileSync(htmlPath, html, 'utf8');

      Logger.info(`HTML report generated: ${htmlPath}`);

      return true;
    } catch (error) {
      Logger.error(`Report generation failed: ${error.message}`);
      return false;
    }
  }

  static escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}

module.exports = ReportGenerator;
