require('dotenv').config();
const express = require('express');
const cors = require('cors');
const dns = require('dns');
const app = express();

// Basic Configuration
const port = process.env.PORT || 3000;

app.use(cors());

// REQUIRED MIDDLEWARE: Parse body structures for POST requests
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use('/public', express.static(`${process.cwd()}/public`));

app.get('/', function(req, res) {
  res.sendFile(process.cwd() + '/views/index.html');
});

// Your first API endpoint
app.get('/api/hello', function(req, res) {
  res.json({ greeting: 'hello API' });
});


// ----- URL SHORTENER MICROSERVICE STORAGE & ENDPOINTS -----

const urlDatabase = [];
let idCounter = 1;

// 1. POST Endpoint: Generates a short URL ID from a given input link
app.post('/api/shorturl', function(req, res) {
  const originalUrl = req.body.url;

  // Strict requirement: Must start with http:// or https://
  if (!/^https?:\/\//i.test(originalUrl)) {
    return res.json({ error: 'invalid url' });
  }

  try {
    // Safely parse the URL structure
    const parsedUrl = new URL(originalUrl);
    
    // Perform DNS lookup on the hostname only
    dns.lookup(parsedUrl.hostname, (err) => {
      if (err) {
        return res.json({ error: 'invalid url' });
      }

      // Check if it already exists in our temporary db array
      let existingEntry = urlDatabase.find(entry => entry.original_url === originalUrl);

      if (existingEntry) {
        return res.json({
          original_url: existingEntry.original_url,
          short_url: existingEntry.short_url
        });
      }

      // Create new record
      const newEntry = {
        original_url: originalUrl,
        short_url: idCounter++
      };

      urlDatabase.push(newEntry);

      return res.json({
        original_url: newEntry.original_url,
        short_url: newEntry.short_url
      });
    });
  } catch (error) {
    return res.json({ error: 'invalid url' });
  }
});

// 2. GET Endpoint: Handles redirection based on the short URL ID
app.get('/api/shorturl/:short_url', function(req, res) {
  const shortUrlParam = parseInt(req.params.short_url, 10);
  
  const match = urlDatabase.find(entry => entry.short_url === shortUrlParam);

  if (match) {
    return res.redirect(match.original_url);
  } else {
    return res.json({ error: 'No short URL found' });
  }
});

// ----------------------------------------------------------


app.listen(port, function() {
  console.log(`Listening on port ${port}`);
});