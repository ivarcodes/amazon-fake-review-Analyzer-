Review Analyzer
Review Analyzer is a Firefox browser extension that helps users analyze reviews directly from web pages. It uses a popup interface and content scripts to collect and process review information from supported websites.

Features
Analyze reviews from web pages
Lightweight and easy to use
Firefox Manifest V3 compatible
Stores user preferences using browser storage
Works across multiple websites
Installation
Load as a Temporary Add-on
Clone this repository:
git clone https://github.com/your-username/review-analyzer.git
cd review-analyzer

Open Firefox and navigate to:
about:debugging

Select This Firefox.
Click Load Temporary Add-on.
Choose the manifest.json file.
The extension will be installed temporarily until Firefox is restarted.

Project Structure
review-analyzer/
├── manifest.json
├── popup.html
├── popup.js
├── content.js
├── styles.css
└── README.md

Permissions
Permission
Description
storage
Save extension settings and data
activeTab
Access the currently active tab
scripting
Execute scripts in web pages
tabs
Interact with browser tabs
Manifest
{
"manifest_version": 3,
"name": "Review Analyzer",
"version": "1.0"
}

Browser Compatibility
Firefox 109+
Manifest V3
Privacy
This extension does not collect, store, or transmit personal user data.

"data_collection_permissions": {
"required": ["none"],
"optional": []
}

Development
After making changes:

Open about:debugging
Find the extension
Click Reload
Refresh the target webpage
Contributing
Contributions are welcome.

Fork the repository
Create a feature branch
Commit your changes
Submit a Pull Request
License
MIT License

Author
Ravi
