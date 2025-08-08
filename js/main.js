const csInterface = new CSInterface();


document.addEventListener('DOMContentLoaded', function() {
    initializePanel();
});

function initializePanel() {
    updateThemeWithAppSkinInfo();
    csInterface.addEventListener(CSInterface.THEME_COLOR_CHANGED_EVENT, updateThemeWithAppSkinInfo);
    
   
    document.addEventListener('contextmenu', function(e) {
        e.preventDefault();
        return false;
    }, false);
    
   
    document.addEventListener('keydown', function(e) {
        if (
            // Ctrl+Shift+I (Dev Tools)
            (e.ctrlKey && e.shiftKey && e.keyCode === 73) ||
            // Ctrl+Shift+C (Dev Tools)
            (e.ctrlKey && e.shiftKey && e.keyCode === 67) ||
            // F12 (Dev Tools)
            e.keyCode === 123 ||
            // Ctrl+S (Save)
            (e.ctrlKey && e.keyCode === 83)
        ) {
            e.preventDefault();
            return false;
        }
    });
}

function updateThemeWithAppSkinInfo() {
    try {
        const hostEnv = csInterface.getHostEnvironment();
        const appSkinInfo = hostEnv.appSkinInfo;
        
        if (appSkinInfo && appSkinInfo.panelBackgroundColor) {
            document.documentElement.style.setProperty(
                '--background-color', 
                toHex(appSkinInfo.panelBackgroundColor)
            );
        }
    } catch (error) {
        console.error('Error updating theme:', error);
    }
}

function toHex({red, green, blue}) {
    const r = Math.round(red).toString(16).padStart(2, '0');
    const g = Math.round(green).toString(16).padStart(2, '0');
    const b = Math.round(blue).toString(16).padStart(2, '0');
    return `#${r}${g}${b}`;
}


window.CEP = {
    applyEffect: (effectId) => {
        return new Promise((resolve, reject) => {
            csInterface.evalScript(`$._PPP_.applyEffect("${effectId}")`, result => {
                if (result) resolve(result);
                else reject('Failed to apply effect');
            });
        });
    }
}; 