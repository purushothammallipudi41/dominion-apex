import os

file_path = '/Users/purushothammallipudi/.gemini/antigravity/scratch/rts-town-builder-v2/public/index.html'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

audio_mixer_html = """
        <!-- Audio Mixer Overlay -->
        <div id="AudioMixerModal" style="display:none; position:absolute; right:20px; top:280px; width:300px; background:rgba(15,23,42,0.95); border:1px solid #00f2ff; border-radius:12px; padding:20px; z-index:5000; pointer-events:auto;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:15px;">
                <h3 style="color:#00f2ff; font-weight:bold; margin:0;">AUDIO MIXER</h3>
                <button onclick="document.getElementById('AudioMixerModal').style.display='none'" style="background:transparent; border:none; color:white; font-size:16px; cursor:pointer;">&times;</button>
            </div>
            
            <div style="margin-bottom:15px;">
                <div style="display:flex; justify-content:space-between; color:white; font-size:12px; margin-bottom:5px;">
                    <span>MASTER</span>
                    <span id="lbl-master">100%</span>
                </div>
                <input type="range" id="sliderMaster" min="0" max="1" step="0.05" value="1" style="width:100%; accent-color:#00f2ff;">
            </div>

            <div style="margin-bottom:15px;">
                <div style="display:flex; justify-content:space-between; color:white; font-size:12px; margin-bottom:5px;">
                    <span>MUSIC</span>
                    <span id="lbl-music">50%</span>
                </div>
                <input type="range" id="sliderMusic" min="0" max="1" step="0.05" value="0.5" style="width:100%; accent-color:#00f2ff;">
            </div>

            <div style="margin-bottom:15px;">
                <div style="display:flex; justify-content:space-between; color:white; font-size:12px; margin-bottom:5px;">
                    <span>SFX</span>
                    <span id="lbl-sfx">100%</span>
                </div>
                <input type="range" id="sliderSFX" min="0" max="1" step="0.05" value="1" style="width:100%; accent-color:#00f2ff;">
            </div>
        </div>
        <button onclick="document.getElementById('AudioMixerModal').style.display='block'" style="position:absolute; right:20px; top:230px; background:#1e293b; color:#00f2ff; border:1px solid #00f2ff; padding:10px 20px; border-radius:8px; font-weight:bold; cursor:pointer; pointer-events:auto; z-index:4000;">AUDIO MIXER</button>
"""

# Insert before Support Centre
if '<!-- Support Centre Overlay -->' in content:
    content = content.replace('<!-- Support Centre Overlay -->', audio_mixer_html + '\n        <!-- Support Centre Overlay -->')

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

print("Injected AudioMixerModal into index.html")
创新
