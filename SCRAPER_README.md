# Everton FC Ticket On-Sale Scraper

A continuous web scraper that monitors the Everton FC ticket on-sale page and extracts event information including event names, dates, and member-specific ticket on-sale times.

## Features

- **Continuous Monitoring**: Automatically checks for updates at regular intervals
- **Change Detection**: Only logs and saves when new events are detected
- **Structured Output**: Saves event data in JSON format with timestamps
- **Screenshots**: Captures page screenshots when changes are detected (useful for debugging)
- **Error Handling**: Graceful error handling with detailed logging

## Setup

### Prerequisites
- Node.js (v14+)
- npm or yarn

### Installation

```bash
# Install dependencies
npm install
```

## Usage

```bash
# Start the scraper
npm start
```

The scraper will:
1. Continuously fetch the Everton FC on-sale dates page
2. Extract event information every 60 seconds (configurable)
3. Save events to `ticket_events.json` when changes are detected
4. Store screenshots in the `screenshots/` directory
5. Log all activity to the console

## Configuration

Edit the `CONFIG` object in `everton-ticket-scraper.js`:

```javascript
const CONFIG = {
  TARGET_URL: 'https://www.evertonfc.com/tickets/on-sale-dates',
  CHECK_INTERVAL: 60000, // Milliseconds between checks (60000 = 1 minute)
  OUTPUT_FILE: 'ticket_events.json',
  SCREENSHOT_DIR: 'screenshots'
};
```

### Adjusting Check Interval
- **5 seconds**: `CHECK_INTERVAL: 5000` (very frequent, CPU intensive)
- **30 seconds**: `CHECK_INTERVAL: 30000` (frequent updates)
- **1 minute**: `CHECK_INTERVAL: 60000` (default, balanced)
- **5 minutes**: `CHECK_INTERVAL: 300000` (less frequent, lower resource usage)

## Output Format

The scraper saves data to `ticket_events.json`:

```json
{
  "lastUpdated": "2025-10-17T12:34:56.789Z",
  "eventCount": 2,
  "events": [
    {
      "eventName": "Everton vs Liverpool",
      "eventDate": "Saturday, 15 November 2025",
      "onsaleInfo": [
        {
          "memberType": "Season Ticket Holder",
          "onSaleTime": "09:00 AM - 17 October 2025"
        },
        {
          "memberType": "General Sale",
          "onSaleTime": "10:00 AM - 20 October 2025"
        }
      ]
    }
  ]
}
```

## Troubleshooting

### Scraper not finding events

1. **Update CSS Selectors**: The website structure may have changed. Inspect the page in your browser and update the selectors in the `extractEventData` function:
   ```javascript
   // Look for event containers - update these selectors
   const eventElements = document.querySelectorAll('[data-test*="event"], .event-card, .on-sale-event');
   ```

2. **Increase Wait Time**: Add more wait time for JavaScript rendering:
   ```javascript
   await page.waitForTimeout(5000); // Increase from 3000
   ```

3. **Check Screenshots**: Review the screenshots in the `screenshots/` folder to see what the scraper is actually seeing

### High CPU/Memory Usage

- Increase `CHECK_INTERVAL` to reduce frequency
- Limit the retention of screenshots by cleaning up old files

### Puppeteer Issues on macOS/Linux

The script includes flags for sandboxing issues. If you encounter permission errors:

```bash
# Install Chrome/Chromium system-wide
# macOS
brew install chromium

# Then update the launcher to use your installed Chrome:
# Change: puppeteer.launch() to puppeteer.launch({ executablePath: '/path/to/chrome' })
```

## Advanced Customization

### Sending Notifications

Add email or webhook notifications when events are detected:

```javascript
async function notifyOnChange(events) {
  // Send email, Slack message, Discord webhook, etc.
  console.log('Sending notification...');
}

// In main loop after detectChanges:
if (detectChanges(previousEvents, events)) {
  await notifyOnChange(events);
}
```

### Database Storage

Instead of JSON file, store in a database:

```javascript
// Add MongoDB, PostgreSQL, etc.
async function saveToDatabase(events) {
  // Save events to DB
}
```

### Adding Filters

Filter events by match type, date range, etc.:

```javascript
function filterEvents(events) {
  return events.filter(e => {
    return e.eventDate.includes('2025') &&
           !e.eventName.includes('U23');
  });
}
```

## Stopping the Scraper

Press `Ctrl+C` to gracefully shut down the scraper.

## Legal Note

Please respect the website's `robots.txt` and terms of service. Adjust the `CHECK_INTERVAL` to avoid overloading the server. Consider reaching out to Everton FC to see if they provide an official API.

## License

ISC
