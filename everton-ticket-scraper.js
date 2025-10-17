const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

// Configuration
const CONFIG = {
  TARGET_URL: 'https://www.evertonfc.com/tickets/on-sale-dates',
  CHECK_INTERVAL: 60000, // Check every 60 seconds
  OUTPUT_FILE: 'ticket_events.json',
  SCREENSHOT_DIR: 'screenshots'
};

// Ensure screenshot directory exists
if (!fs.existsSync(CONFIG.SCREENSHOT_DIR)) {
  fs.mkdirSync(CONFIG.SCREENSHOT_DIR);
}

/**
 * Parse event data from the page
 */
async function extractEventData(page) {
  const events = await page.evaluate(() => {
    const eventData = [];

    // Look for event containers - adjust selectors based on actual HTML structure
    const eventElements = document.querySelectorAll('[data-test*="event"], .event-card, .on-sale-event, [class*="event"]');

    eventElements.forEach((element) => {
      try {
        const event = {
          eventName: element.querySelector('h2, h3, [class*="title"]')?.textContent?.trim() || 'N/A',
          eventDate: element.querySelector('[class*="date"], time')?.textContent?.trim() || 'N/A',
          onsaleInfo: []
        };

        // Look for member-specific on-sale times
        const memberGroups = element.querySelectorAll('[class*="member"], [class*="sale"]');
        memberGroups.forEach((group) => {
          const memberType = group.querySelector('[class*="type"], strong')?.textContent?.trim() || 'General';
          const onSaleTime = group.querySelector('[class*="time"]')?.textContent?.trim() || 'TBD';

          if (memberType && onSaleTime) {
            event.onsaleInfo.push({
              memberType,
              onSaleTime
            });
          }
        });

        if (event.eventName !== 'N/A') {
          eventData.push(event);
        }
      } catch (e) {
        console.error('Error extracting event:', e);
      }
    });

    return eventData;
  });

  return events;
}

/**
 * Compare new events with previous data to detect changes
 */
function detectChanges(oldEvents, newEvents) {
  const oldJson = JSON.stringify(oldEvents);
  const newJson = JSON.stringify(newEvents);
  return oldJson !== newJson;
}

/**
 * Save events to file
 */
function saveEvents(events) {
  const timestamp = new Date().toISOString();
  const data = {
    lastUpdated: timestamp,
    eventCount: events.length,
    events
  };

  fs.writeFileSync(CONFIG.OUTPUT_FILE, JSON.stringify(data, null, 2));
  console.log(`[${timestamp}] Saved ${events.length} events to ${CONFIG.OUTPUT_FILE}`);
}

/**
 * Take a screenshot for debugging
 */
async function takeScreenshot(page, label) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = path.join(CONFIG.SCREENSHOT_DIR, `${label}-${timestamp}.png`);
  await page.screenshot({ path: filename, fullPage: true });
  console.log(`Screenshot saved: ${filename}`);
}

/**
 * Main scraper loop
 */
async function runScraper() {
  let browser;
  let previousEvents = [];

  try {
    browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    console.log('Starting Everton FC ticket on-sale scraper...');
    console.log(`Target URL: ${CONFIG.TARGET_URL}`);
    console.log(`Check interval: ${CONFIG.CHECK_INTERVAL}ms`);
    console.log('---');

    // Continuous monitoring loop
    while (true) {
      const page = await browser.newPage();

      try {
        console.log(`\n[${new Date().toISOString()}] Fetching page...`);

        // Navigate to page with increased timeout
        await page.goto(CONFIG.TARGET_URL, {
          waitUntil: 'networkidle2',
          timeout: 30000
        });

        // Wait for potential event containers to load
        await page.waitForSelector('body', { timeout: 5000 }).catch(() => {
          console.log('Body selector timeout - continuing anyway');
        });

        // Allow additional time for JavaScript to render
        await page.waitForTimeout(3000);

        // Extract event data
        const events = await extractEventData(page);
        console.log(`Found ${events.length} events`);

        if (events.length > 0) {
          console.log('Events:', JSON.stringify(events, null, 2));
        }

        // Check for changes
        if (detectChanges(previousEvents, events)) {
          console.log('✓ Changes detected! Updating data...');
          await takeScreenshot(page, 'event-update');
          previousEvents = events;
          saveEvents(events);
        } else {
          console.log('No changes detected');
        }

      } catch (error) {
        console.error(`Error during scraping: ${error.message}`);
        await takeScreenshot(page, 'error').catch(() => {});
      } finally {
        await page.close();
      }

      // Wait before next check
      console.log(`Waiting ${CONFIG.CHECK_INTERVAL / 1000}s until next check...`);
      await new Promise(resolve => setTimeout(resolve, CONFIG.CHECK_INTERVAL));
    }

  } catch (error) {
    console.error(`Fatal error: ${error.message}`);
    process.exit(1);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down scraper...');
  process.exit(0);
});

// Run scraper
runScraper().catch(console.error);
