async function navigateAndVerifyHomepage(page, url = 'https://www.edureka.co/', timeout = 35000) {
  let response = null;
  try {
    response = await page.goto(url, {
      waitUntil: 'domcontentloaded',
      timeout
    });
  } catch (error) {
    const isTimeout = error && /Timeout/i.test(error.message);
    const currentUrl = page.url();
    const hasDocument = isTimeout
      && currentUrl.startsWith('https://www.edureka.co')
      && await page.evaluate(() => Boolean(document.body && document.body.innerText.trim().length > 0)).catch(() => false);

    if (!hasDocument) {
      throw new Error(`Failed to navigate to ${url}: ${error.message}`);
    }
  }

  const status = response ? response.status() : null;
  const title = await page.title().catch(() => '');

  if (status === 403 || /request could not be satisfied|403 error/i.test(title)) {
    throw new Error(
      `Edureka homepage is unavailable: blocked by CloudFront (HTTP ${status ?? 'unknown'}, title: "${title}").`
    );
  }

  if (status && status >= 400) {
    throw new Error(`Edureka homepage failed to load (HTTP ${status}, title: "${title}").`);
  }

  return { response, status, title };
}

module.exports = { navigateAndVerifyHomepage };
