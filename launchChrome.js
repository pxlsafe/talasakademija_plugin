const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');

function launchTalasAkademija() {
    const url = 'https://skool.com/talasakademija';
    
    // Check operating system
    const isMac = process.platform === 'darwin';
    
    if (isMac) {
        // macOS Chrome path
        const chromePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
        exec(`"${chromePath}" --app="${url}"`, (error) => {
            if (error) {
                console.error('Error launching Chrome:', error);
                // Fallback to default browser
                exec(`open "${url}"`);
            }
        });
    } else {
        // Windows Chrome paths to check
        const chromePaths = [
            path.join(process.env['ProgramFiles'], 'Google/Chrome/Application/chrome.exe'),
            path.join(process.env['ProgramFiles(x86)'], 'Google/Chrome/Application/chrome.exe'),
            path.join(process.env['LocalAppData'], 'Google/Chrome/Application/chrome.exe')
        ];
        
        const chromePath = chromePaths.find(path => fs.existsSync(path));
        
        if (chromePath) {
            exec(`"${chromePath}" --app="${url}"`, (error) => {
                if (error) {
                    console.error('Error launching Chrome:', error);
                    // Fallback to default browser
                    exec(`start ${url}`);
                }
            });
        } else {
            // If Chrome isn't found, open in default browser
            exec(`start ${url}`);
        }
    }
}

module.exports = { launchTalasAkademija };
