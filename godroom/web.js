// Web build only (replaces android.js). Gives the game's "Save video" button a browser download.
// If a host already provides window.claude (for example a claude.ai page), leave it alone.
if (!window.claude) window.claude = { use: async name => name !== 'downloads' ? null : {
  async save({ filename, data }) {
    const url = URL.createObjectURL(data), a = document.createElement('a');
    a.href = url; a.download = filename; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
} };
