class LinkHistory {
    constructor() {
        this.links = [];
        this.maxLinks = 5;
        
        // Wait for DOM to be ready
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.init());
        } else {
            this.init();
        }
    }

    init() {
        this.initUI();
        this.loadFromLocalStorage();
        this.setupTabListener();
    }

    setupTabListener() {
        const observer = new MutationObserver(() => {
            const skoolTab = document.querySelector('.skool-panel');
            if (this.button) {
                this.button.style.display = skoolTab ? 'block' : 'none';
            }
        });

        observer.observe(document.body, { childList: true, subtree: true });
        
        const skoolTab = document.querySelector('.skool-panel');
        if (this.button && skoolTab) {
            this.button.style.display = 'block';
        }
    }

    initUI() {
        const button = document.createElement('button');
        button.className = 'history-button';
        button.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            width: 40px;
            height: 40px;
            padding: 8px;
            background: #0093E9;
            border: none;
            border-radius: 50%;
            cursor: pointer;
            z-index: 9999;
            display: block;
        `;
        
        button.innerHTML = `
            <svg viewBox="0 0 24 24" fill="white" width="24" height="24">
                <path d="M13.5 8H12v5l4.28 2.54.72-1.21-3.5-2.08V8M13 3a9 9 0 0 0-9 9H1l4 3.99L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.954 8.954 0 0 0 13 21a9 9 0 0 0 0-18z"/>
            </svg>
        `;

        const container = document.createElement('div');
        container.className = 'link-history';
        container.style.cssText = `
            display: none;
            position: fixed;
            bottom: 70px;
            right: 20px;
            width: 300px;
            max-height: 400px;
            overflow-y: auto;
            background: #1a1a1a;
            border-radius: 8px;
            padding: 16px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.2);
            z-index: 999;
        `;

        container.addEventListener('contextmenu', (e) => e.stopPropagation());

        const title = document.createElement('div');
        title.className = 'link-history-title';
        title.textContent = 'Nedavni linkovi';
        title.style.marginBottom = '12px';
        title.style.color = 'white';
        
        container.appendChild(title);
        document.body.appendChild(button);
        document.body.appendChild(container);

        this.button = button;
        this.container = container;

        button.onclick = () => {
            const isVisible = container.style.display === 'block';
            container.style.display = isVisible ? 'none' : 'block';
            if (!isVisible) {
                this.checkLinksStatus();
            }
        };

        const style = document.createElement('style');
        style.textContent = `
            @keyframes fadeIn {
                from { opacity: 0; transform: translateY(20px); }
                to { opacity: 1; transform: translateY(0); }
            }
            @keyframes fadeOut {
                from { opacity: 1; transform: translateY(0); }
                to { opacity: 0; transform: translateY(20px); }
            }
        `;
        document.head.appendChild(style);
    }

    async checkLinksStatus() {
        if (!window.VIMEO_CONFIG || !window.VIMEO_CONFIG.accessToken) {
            console.error('Vimeo konfiguracija nije dostupna');
            return;
        }

        const links = [...this.links];
        const deadLinks = [];
        
        for (let link of links) {
            const videoId = link.split('/').pop();
            try {
                const response = await fetch(`https://api.vimeo.com/videos/${videoId}`, {
                    headers: {
                        'Authorization': `Bearer ${window.VIMEO_CONFIG.accessToken}`,
                        'Accept': 'application/vnd.vimeo.*+json;version=3.4'
                    }
                });
                
                if (!response.ok) {
                    deadLinks.push(link);
                }
            } catch (error) {
                console.error('Error checking link status:', error);
                deadLinks.push(link);
            }
        }

        if (deadLinks.length > 0) {
            this.links = this.links.filter(link => !deadLinks.includes(link));
            this.saveToLocalStorage();
        }
        
        this.updateUI();
    }

    updateUI() {
        const container = document.querySelector('.link-history');
        const linksContainer = document.createElement('div');
        
        this.links.forEach(link => {
            const linkItem = document.createElement('div');
            linkItem.className = 'link-item';
            linkItem.setAttribute('data-link', link);
            linkItem.style.cssText = `
                display: flex;
                flex-direction: column;
                margin-bottom: 8px;
                padding: 8px;
                background: rgba(255, 255, 255, 0.1);
                border-radius: 4px;
                color: white;
                -webkit-user-select: text;
                user-select: text;
                -webkit-context-menu: enabled;
                context-menu: enabled;
            `;
            
            const topRow = document.createElement('div');
            topRow.style.cssText = `
                display: flex;
                align-items: center;
                gap: 8px;
                width: 100%;
            `;

            const expandIcon = document.createElement('span');
            expandIcon.innerHTML = '▶';
            expandIcon.style.cssText = `
                cursor: pointer;
                transition: transform 0.3s;
                font-size: 10px;
                color: #0093E9;
                user-select: none;
            `;
            
            const linkPreview = document.createElement('div');
            linkPreview.className = 'link-preview';
            linkPreview.textContent = link;
            linkPreview.style.cssText = `
                flex: 1;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                color: #0093E9;
                -webkit-user-select: text;
                user-select: text;
                -webkit-context-menu: enabled;
                context-menu: enabled;
            `;

            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'talas-btn talas-btn-danger talas-btn-icon';
            deleteBtn.innerHTML = '🗑️';
            deleteBtn.style.width = '32px';
            deleteBtn.style.height = '32px';
            deleteBtn.style.padding = '4px';
            deleteBtn.title = 'Obriši video';
            
            const fullLinkContainer = document.createElement('div');
            fullLinkContainer.style.cssText = `
                display: none;
                background: rgba(0, 0, 0, 0.3);
                padding: 8px;
                border-radius: 4px;
                margin-top: 8px;
                word-break: break-all;
                font-size: 0.9em;
                -webkit-user-select: text;
                user-select: text;
                -webkit-context-menu: enabled;
                context-menu: enabled;
            `;
            fullLinkContainer.textContent = link;

            let isExpanded = false;
            const toggleExpand = () => {
                isExpanded = !isExpanded;
                expandIcon.style.transform = isExpanded ? 'rotate(90deg)' : 'rotate(0)';
                fullLinkContainer.style.display = isExpanded ? 'block' : 'none';
            };

            expandIcon.onclick = toggleExpand;
            linkPreview.onclick = toggleExpand;

            deleteBtn.onclick = async (e) => {
                e.stopPropagation();
                await this.deleteLink(link);
            };

            topRow.appendChild(expandIcon);
            topRow.appendChild(linkPreview);
            topRow.appendChild(deleteBtn);
            linkItem.appendChild(topRow);
            linkItem.appendChild(fullLinkContainer);
            linksContainer.appendChild(linkItem);

            linkItem.addEventListener('contextmenu', (e) => e.stopPropagation());
            topRow.addEventListener('contextmenu', (e) => e.stopPropagation());
            linkPreview.addEventListener('contextmenu', (e) => e.stopPropagation());
            fullLinkContainer.addEventListener('contextmenu', (e) => e.stopPropagation());
        });

        while (container.children.length > 1) {
            container.removeChild(container.lastChild);
        }
        container.appendChild(linksContainer);
    }

    async addLink(link) {
        this.links.unshift(link);
        if (this.links.length > this.maxLinks) {
            this.links.pop();
        }
        this.updateUI();
        this.saveToLocalStorage();
    }

    saveToLocalStorage() {
        localStorage.setItem('videoLinkHistory', JSON.stringify(this.links));
    }

    loadFromLocalStorage() {
        const saved = localStorage.getItem('videoLinkHistory');
        if (saved) {
            this.links = JSON.parse(saved);
            this.updateUI();
        }
    }

    async deleteLink(link) {
        // Create custom confirmation dialog
        const overlay = document.createElement('div');
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0, 0, 0, 0.7);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10000;
        `;

        const dialog = document.createElement('div');
        dialog.style.cssText = `
            background: #1a1a1a;
            border-radius: 8px;
            padding: 20px;
            width: 300px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        `;

        const message = document.createElement('div');
        message.textContent = 'Da li ste sigurni da želite da obrišete ovaj video?';
        message.style.cssText = `
            color: white;
            margin-bottom: 20px;
            text-align: center;
        `;

        const buttonContainer = document.createElement('div');
        buttonContainer.style.cssText = `
            display: flex;
            justify-content: center;
            gap: 10px;
        `;

        const confirmButton = document.createElement('button');
        confirmButton.textContent = 'Obriši';
        confirmButton.style.cssText = `
            padding: 8px 16px;
            background: #dc3545;
            color: white;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-size: 14px;
        `;
        confirmButton.onmouseover = () => confirmButton.style.background = '#c82333';
        confirmButton.onmouseout = () => confirmButton.style.background = '#dc3545';

        const cancelButton = document.createElement('button');
        cancelButton.textContent = 'Otkaži';
        cancelButton.style.cssText = `
            padding: 8px 16px;
            background: #6c757d;
            color: white;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-size: 14px;
        `;
        cancelButton.onmouseover = () => cancelButton.style.background = '#5a6268';
        cancelButton.onmouseout = () => cancelButton.style.background = '#6c757d';

        buttonContainer.appendChild(cancelButton);
        buttonContainer.appendChild(confirmButton);
        dialog.appendChild(message);
        dialog.appendChild(buttonContainer);
        overlay.appendChild(dialog);
        document.body.appendChild(overlay);

        try {
            const confirmed = await new Promise((resolve) => {
                confirmButton.onclick = () => {
                    overlay.remove();
                    resolve(true);
                };
                cancelButton.onclick = () => {
                    overlay.remove();
                    resolve(false);
                };
            });

            if (!confirmed) return;

            if (!window.VIMEO_CONFIG || !window.VIMEO_CONFIG.accessToken) {
                console.error('Vimeo konfiguracija nije dostupna');
                return;
            }

            const videoId = link.split('/').pop();
            
            if (videoId) {
                try {
                    const response = await fetch(`https://api.vimeo.com/videos/${videoId}`, {
                        method: 'DELETE',
                        headers: {
                            'Authorization': `Bearer ${window.VIMEO_CONFIG.accessToken}`,
                            'Content-Type': 'application/json',
                            'Accept': 'application/vnd.vimeo.*+json;version=3.4'
                        }
                    });

                    if (!response.ok && response.status !== 404) {
                        throw new Error('Greška pri brisanju videa sa Vimeo-a');
                    }

                    this.links = this.links.filter(l => l !== link);
                    this.saveToLocalStorage();
                    this.updateUI();
                    
                    // Use the existing notification system
                    window.showNotification('Video je uspešno obrisan', 'success');

                } catch (error) {
                    console.error('Greška pri brisanju sa Vimeo-a:', error);
                    window.showNotification('Greška pri brisanju videa. Pokušajte ponovo.', 'error');
                }
            }
        } catch (error) {
            console.error('Greška pri brisanju videa:', error);
            window.showNotification('Greška pri brisanju videa. Pokušajte ponovo.', 'error');
        }
    }
}

window.linkHistory = new LinkHistory();