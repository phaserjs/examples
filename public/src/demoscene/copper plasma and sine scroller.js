//  Real-Time Copper Plasma & Dual-Layer Sine Scroller — classic 4-wave trigonometric plasma
//  rendered to a crisp CanvasTexture with live palette cycling and DynamicBitmapText sine scroller.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('knight3', 'assets/fonts/retro/knight3.png');
        this.load.image('coolmetal', 'assets/fonts/retro/16x16-cool-metal.png');
    }

    create ()
    {
        this.cache.bitmapFont.add('knight3', Phaser.GameObjects.RetroFont.Parse(this, {
            image: 'knight3',
            width: 31,
            height: 25,
            chars: Phaser.GameObjects.RetroFont.TEXT_SET6,
            charsPerRow: 10,
            spacing: { x: 1, y: 1 }
        }));

        this.cache.bitmapFont.add('coolmetal', Phaser.GameObjects.RetroFont.Parse(this, {
            image: 'coolmetal',
            width: 16,
            height: 16,
            chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ/?!()-.,\'"0123456789 ',
            charsPerRow: 20
        }));

        //  Low-res 160x120 CanvasTexture upscaled 5x for authentic chunky 60fps plasma
        this.pw = 160;
        this.ph = 120;

        if (this.textures.exists('plasmaTex'))
        {
            this.textures.remove('plasmaTex');
        }

        this.plasmaCanvas = this.textures.createCanvas('plasmaTex', this.pw, this.ph);
        this.ctx = this.plasmaCanvas.getContext();
        this.imageData = this.ctx.createImageData(this.pw, this.ph);
        this.pixels32 = new Uint32Array(this.imageData.data.buffer);

        this.add.image(400, 300, 'plasmaTex').setDisplaySize(800, 600).setDepth(0);

        //  Precompute sin lookup table and 4 classic demoscene palettes (256 entries each)
        this.sinTable = new Float32Array(512);
        for (let i = 0; i < 512; i++)
        {
            this.sinTable[i] = Math.sin((i / 512) * Math.PI * 2);
        }

        this.palettes = [
            { name: 'AMIGA COPPER', data: this.buildPalette((t) => [
                128 + 127 * Math.sin(t * Math.PI * 2),
                110 + 110 * Math.sin(t * Math.PI * 2 + 1.4),
                148 + 107 * Math.sin(t * Math.PI * 2 + 2.9)
            ]) },
            { name: 'NEON ACID', data: this.buildPalette((t) => [
                90 + 135 * Math.sin(t * Math.PI * 4 + 0.5),
                140 + 115 * Math.sin(t * Math.PI * 2 + 2.1),
                128 + 127 * Math.cos(t * Math.PI * 2)
            ]) },
            { name: 'MOLTEN FIRE', data: this.buildPalette((t) => [
                160 + 95 * Math.sin(t * Math.PI * 2),
                95 + 125 * Math.sin(t * Math.PI * 2 - 1.1),
                40 + 80 * Math.sin(t * Math.PI * 4 + 2.6)
            ]) },
            { name: 'CYBER ICE', data: this.buildPalette((t) => [
                60 + 95 * Math.sin(t * Math.PI * 2 + 2.6),
                140 + 115 * Math.sin(t * Math.PI * 2 + 0.8),
                175 + 80 * Math.cos(t * Math.PI * 2)
            ]) }
        ];
        this.paletteIndex = 0;

        //  Metallic Phaser 4.3 gradient chrome rails framing the plasma viewport
        const rails = this.add.graphics().setDepth(3);
        rails.fillLinearGradient(0, 0, 0, 56, [ 0x050814, 0x162447, 0x090f24 ]);
        rails.fillRect(0, 0, 800, 56);
        rails.fillLinearGradient(0, 56, 0, 64, [ 0x38bdf8, 0xffffff, 0x1d4ed8 ]);
        rails.fillRect(0, 56, 800, 8);

        rails.fillLinearGradient(0, 536, 0, 544, [ 0xf472b6, 0xffffff, 0x7c3aed ]);
        rails.fillRect(0, 536, 800, 8);
        rails.fillLinearGradient(0, 544, 0, 600, [ 0x090f24, 0x030712 ]);
        rails.fillRect(0, 544, 800, 56);

        //  Top retro header
        this.add.bitmapText(24, 28, 'coolmetal', 'COPPER PLASMA').setOrigin(0, 0.5).setScale(1.45).setDepth(4);
        this.paletteText = this.add.text(776, 28, '', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#fde047'
        }).setOrigin(1, 0.5).setDepth(4);

        //  Dual-layer sine-wave bitmap scroller (dark drop shadow + bright chrome foreground)
        this.phase = 0;
        this.warpX = 0.5;
        this.warpY = 0.5;
        this.autoCycle = true;

        const msg = '          REAL-TIME 4-WAVE TRIGONOMETRIC COPPER PLASMA IN PHASER 4!   '
            + 'WRITING DIRECTLY TO A 32-BIT PIXEL BUFFER AT 60 FRAMES PER SECOND WITH ZERO ALLOCATIONS!   '
            + 'MOVE THE POINTER TO WARP WAVE FREQUENCY AND SINE AMPLITUDE ... '
            + 'CLICK OR PRESS 1-4 TO CYCLE CLASSIC DEMOSCENE PALETTES!   '
            + 'PRESS SPACE TO PAUSE OR RESUME PALETTE SHIFTING...          ';

        this.shadowScroller = this.add.dynamicBitmapText(8, 294, 'knight3', msg)
            .setScale(2.35)
            .setTint(0x000000)
            .setAlpha(0.65)
            .setDepth(5);

        this.mainScroller = this.add.dynamicBitmapText(0, 286, 'knight3', msg)
            .setScale(2.35)
            .setDepth(6);

        const applyWave = (data) =>
        {
            const amp = 34 + this.warpY * 56;
            data.y += Math.sin(this.phase * 3.8 + data.index * 0.42) * amp;
            return data;
        };

        this.shadowScroller.setDisplayCallback(applyWave);
        this.mainScroller.setDisplayCallback(applyWave);

        //  Bottom controls footer
        this.add.text(400, 572, 'MOVE MOUSE: WARP PLASMA + WAVE  |  CLICK / 1-4: PALETTE  |  SPACE: TOGGLE CYCLE', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1'
        }).setOrigin(0.5).setDepth(5);

        this.input.on('pointermove', pointer =>
        {
            this.warpX = Phaser.Math.Clamp(pointer.x / 800, 0, 1);
            this.warpY = Phaser.Math.Clamp(pointer.y / 600, 0, 1);
        });

        this.input.on('pointerdown', () =>
        {
            this.setPalette((this.paletteIndex + 1) % this.palettes.length);
        });

        const digits = [ 'ONE', 'TWO', 'THREE', 'FOUR' ];
        digits.forEach((keyName, idx) =>
        {
            this.input.keyboard.addKey(keyName).on('down', () => this.setPalette(idx));
        });

        this.input.keyboard.addKey('SPACE').on('down', () =>
        {
            this.autoCycle = !this.autoCycle;
            this.updatePaletteLabel();
        });

        this.updatePaletteLabel();
    }

    buildPalette (fn)
    {
        const arr = new Uint32Array(256);
        for (let i = 0; i < 256; i++)
        {
            const rgb = fn(i / 256);
            const r = Phaser.Math.Clamp(Math.round(rgb[0]), 0, 255);
            const g = Phaser.Math.Clamp(Math.round(rgb[1]), 0, 255);
            const b = Phaser.Math.Clamp(Math.round(rgb[2]), 0, 255);
            arr[i] = (255 << 24) | (b << 16) | (g << 8) | r;
        }
        return arr;
    }

    setPalette (index)
    {
        this.paletteIndex = index;
        this.updatePaletteLabel();
    }

    updatePaletteLabel ()
    {
        const p = this.palettes[this.paletteIndex];
        this.paletteText.setText(`PALETTE ${this.paletteIndex + 1}/4: ${p.name}${this.autoCycle ? '' : ' [LOCKED]'}`);
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 50) / 1000;
        this.phase += dt;

        const w = this.pw;
        const h = this.ph;
        const px = this.pixels32;
        const pal = this.palettes[this.paletteIndex].data;
        const shift = this.autoCycle ? Math.floor(this.phase * 55) & 255 : 0;

        const t1 = this.phase * 2.1;
        const t2 = this.phase * 1.4;
        const cx = 80 + Math.sin(this.phase * 0.9) * 42 + (this.warpX - 0.5) * 60;
        const cy = 60 + Math.cos(this.phase * 1.1) * 32 + (this.warpY - 0.5) * 40;
        const freq = 0.055 + this.warpX * 0.055;

        let idx = 0;
        for (let y = 0; y < h; y++)
        {
            const dy = y - cy;
            const dy2 = dy * dy;
            const v2 = Math.sin(y * freq + t2);

            for (let x = 0; x < w; x++)
            {
                const dx = x - cx;
                const v1 = Math.sin(x * freq + t1);
                const v3 = Math.sin((x + y) * 0.045 - t1 * 0.8);
                const v4 = Math.sin(Math.sqrt(dx * dx + dy2) * 0.11 - t2 * 1.8);

                const colorIdx = (Math.floor((v1 + v2 + v3 + v4 + 4) * 32) + shift) & 255;
                px[idx++] = pal[colorIdx];
            }
        }

        this.ctx.putImageData(this.imageData, 0, 0);
        this.plasmaCanvas.refresh();

        //  Scroll both shadow and main sine-wave scrollers in sync
        const scrollStep = 175 * dt;
        this.mainScroller.scrollX += scrollStep;
        this.shadowScroller.scrollX = this.mainScroller.scrollX;

        if (this.mainScroller.scrollX > 6600)
        {
            this.mainScroller.scrollX = 0;
            this.shadowScroller.scrollX = 0;
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    parent: 'phaser-example',
    width: 800,
    height: 600,
    pixelArt: true,
    backgroundColor: '#050814',
    scene: Example
};

const game = new Phaser.Game(config);
