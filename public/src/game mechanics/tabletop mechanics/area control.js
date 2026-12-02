class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 26, 'Area Control', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Scoreboard strip
        this.p1Hud = this.add.text(56, 62, '', { font: 'bold 17px Arial', fill: '#fb923c' });
        this.p2Hud = this.add.text(744, 62, '', { font: 'bold 17px Arial', fill: '#38bdf8' }).setOrigin(1, 0);
        this.statusText = this.add.text(400, 64, 'Click any region to deploy Orange forces!', {
            font: 'bold 14px Arial',
            fill: '#fde68a'
        }).setOrigin(0.5, 0);

        //  5 contiguous war-map regions (3 top, 2 bottom — mirroring Risk / El Grande)
        this.regions = [
            { name: 'PEAKS', vp: 3, x: 52, y: 100, w: 224, h: 178, a: 3, b: 1 },
            { name: 'CITADEL', vp: 4, x: 288, y: 100, w: 224, h: 178, a: 2, b: 2 },
            { name: 'HARBOR', vp: 2, x: 524, y: 100, w: 224, h: 178, a: 1, b: 3 },
            { name: 'SUN PLAINS', vp: 3, x: 52, y: 290, w: 342, h: 184, a: 4, b: 2 },
            { name: 'IRON VALE', vp: 3, x: 406, y: 290, w: 342, h: 184, a: 1, b: 4 }
        ];

        this.mapGfx = this.add.graphics();
        this.autoDemo = true;
        this.deploySide = 'a';

        this.regions.forEach((r) =>
        {
            r.nameTxt = this.add.text(r.x + 14, r.y + 12, `${r.name}  (${r.vp} VP)`, {
                font: 'bold 14px Arial',
                fill: '#f8fafc'
            });
            r.ownerTxt = this.add.text(r.x + r.w - 14, r.y + 12, '', {
                font: 'bold 13px Arial',
                fill: '#ffffff'
            }).setOrigin(1, 0);
            r.countTxt = this.add.text(r.x + r.w / 2, r.y + r.h - 24, '', {
                font: 'bold 14px Arial',
                fill: '#e2e8f0'
            }).setOrigin(0.5);

            const zone = this.add.zone(r.x + r.w / 2, r.y + r.h / 2, r.w, r.h).setInteractive({ useHandCursor: true });
            zone.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.reinforce(r, this.deploySide);
                if (this.deploySide === 'a')
                {
                    //  Rival reinforces a contested or neighboring region
                    this.time.delayedCall(450, () =>
                    {
                        const target = Phaser.Utils.Array.GetRandom(this.regions);
                        this.reinforce(target, 'b');
                    });
                }
            });
        });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue' ],
            lifespan: 400,
            speed: { min: 50, max: 150 },
            scale: { start: 0.35, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Toggle faction / Reset buttons
        this.sideBtn = this.makeButton(278, 516, 224, 36, 'DEPLOYING: ORANGE', 0xea580c, () =>
        {
            this.autoDemo = false;
            this.deploySide = this.deploySide === 'a' ? 'b' : 'a';
            this.sideBtn.rect.setFillStyle(this.deploySide === 'a' ? 0xea580c : 0x0284c7);
            this.sideBtn.txt.setText(this.deploySide === 'a' ? 'DEPLOYING: ORANGE' : 'DEPLOYING: BLUE');
        });

        this.makeButton(522, 516, 156, 36, 'RESET MAP', 0x475569, () =>
        {
            this.autoDemo = false;
            const init = [ [ 3, 1 ], [ 2, 2 ], [ 1, 3 ], [ 4, 2 ], [ 1, 4 ] ];
            this.regions.forEach((r, i) =>
            {
                r.a = init[i][0];
                r.b = init[i][1];
            });
            this.redrawMap();
        });

        this.add.text(400, 570, 'Click any region to add troops — holding the strict majority flips territory control & earns its VP', {
            font: '14px Arial',
            fill: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.redrawMap();

        //  Auto-demo flips Citadel right away so control shift is vivid
        this.time.delayedCall(550, () =>
        {
            if (this.autoDemo)
            {
                this.reinforce(this.regions[1], 'a');
            }
        });

        this.time.addEvent({
            delay: 1900,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                const r = Phaser.Utils.Array.GetRandom(this.regions);
                const side = r.a <= r.b ? 'a' : 'b';
                this.reinforce(r, side);
            }
        });
    }

    makeButton (x, y, w, h, label, color, onClick)
    {
        const rect = this.add.rectangle(x, y, w, h, color)
            .setStrokeStyle(2, 0xffffff, 0.75)
            .setInteractive({ useHandCursor: true });
        const txt = this.add.text(x, y, label, { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        rect.on('pointerdown', onClick);
        return { rect, txt };
    }

    reinforce (region, side)
    {
        const prevOwner = region.a > region.b ? 'a' : (region.b > region.a ? 'b' : 'tie');
        if (region[side] < 8)
        {
            region[side]++;
        }
        else
        {
            region.a = Math.max(1, region.a - 3);
            region.b = Math.max(1, region.b - 3);
        }

        const newOwner = region.a > region.b ? 'a' : (region.b > region.a ? 'b' : 'tie');
        if (newOwner !== prevOwner)
        {
            this.sparks.explode(16, region.x + region.w / 2, region.y + region.h / 2);
            const label = newOwner === 'a' ? 'ORANGE' : (newOwner === 'b' ? 'BLUE' : 'CONTESTED');
            this.statusText.setText(`${region.name} is now ${label}!`).setFill(newOwner === 'a' ? '#fb923c' : '#38bdf8');
        }
        this.redrawMap();
    }

    redrawMap ()
    {
        this.mapGfx.clear();
        let vpA = 0;
        let vpB = 0;

        this.regions.forEach((r) =>
        {
            let fill = 0x475569;
            let border = 0x94a3b8;
            let tag = 'TIED';

            if (r.a > r.b)
            {
                fill = 0xea580c;
                border = 0xfb923c;
                tag = 'ORANGE';
                vpA += r.vp;
            }
            else if (r.b > r.a)
            {
                fill = 0x0284c7;
                border = 0x38bdf8;
                tag = 'BLUE';
                vpB += r.vp;
            }

            this.mapGfx.fillStyle(fill, 0.28);
            this.mapGfx.fillRoundedRect(r.x, r.y, r.w, r.h, 12);
            this.mapGfx.lineStyle(3, border, 0.95);
            this.mapGfx.strokeRoundedRect(r.x, r.y, r.w, r.h, 12);

            //  Draw Orange & Blue unit cubes inside the region
            for (let i = 0; i < r.a; i++)
            {
                this.mapGfx.fillStyle(0xf97316, 1);
                this.mapGfx.fillRoundedRect(r.x + 18 + i * 24, r.y + 58, 18, 18, 4);
                this.mapGfx.lineStyle(2, 0xffedd5, 0.9);
                this.mapGfx.strokeRoundedRect(r.x + 18 + i * 24, r.y + 58, 18, 18, 4);
            }

            for (let i = 0; i < r.b; i++)
            {
                this.mapGfx.fillStyle(0x38bdf8, 1);
                this.mapGfx.fillRoundedRect(r.x + 18 + i * 24, r.y + 100, 18, 18, 4);
                this.mapGfx.lineStyle(2, 0xe0f2fe, 0.9);
                this.mapGfx.strokeRoundedRect(r.x + 18 + i * 24, r.y + 100, 18, 18, 4);
            }

            r.ownerTxt.setText(tag).setFill(r.a > r.b ? '#fdba74' : (r.b > r.a ? '#7dd3fc' : '#cbd5e1'));
            r.countTxt.setText(`Orange ${r.a}  vs  Blue ${r.b}`);
        });

        this.p1Hud.setText(`ORANGE: ${vpA} VP`);
        this.p2Hud.setText(`BLUE: ${vpB} VP`);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e2e',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
