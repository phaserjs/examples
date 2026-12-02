class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/skies/sky1.png');
        this.load.spritesheet('player', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('crate', 'assets/sprites/crate32.png');
        this.load.image('mushroom', 'assets/sprites/mushroom2.png');
        this.load.image('slime', 'assets/sprites/slime.png');
        this.load.image('ufo', 'assets/sprites/ufo.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.bg = this.add.image(400, 300, 'sky').setTint(0x283663);

        //  Brick floor & ceiling framing the secret Warp Zone chamber
        for (let x = 16; x < 800; x += 32)
        {
            this.add.image(x, 488, 'crate').setTint(0x9a4c36);
            this.add.image(x, 520, 'crate').setTint(0x7c3a28);
            this.add.image(x, 152, 'crate').setTint(0x7c3a28);
        }

        //  World progression skip timeline (W1..W8)
        this.timelineGfx = this.add.graphics().setDepth(10);
        this.worldX = [];
        for (let w = 1; w <= 8; w++)
        {
            const wx = 115 + (w - 1) * 82;
            this.worldX.push(wx);
            this.add.circle(wx, 108, 14, w === 1 ? 0x38bdf8 : 0x1e293b)
                .setStrokeStyle(2, 0x94a3b8).setDepth(11);
            this.add.text(wx, 108, `W${w}`, {
                fontFamily: 'monospace',
                fontSize: '11px',
                fontStyle: 'bold',
                color: '#ffffff'
            }).setOrigin(0.5).setDepth(12);
        }

        //  Three classic Warp Pipes leading to Worlds 4, 6, and 8
        this.pipes = [
            { world: 4, x: 200, label: 'WORLD 4', icon: 'mushroom', scale: 0.65, tint: 0x265947 },
            { world: 6, x: 400, label: 'WORLD 6', icon: 'slime', scale: 0.9, tint: 0x6b3a5b },
            { world: 8, x: 600, label: 'WORLD 8', icon: 'ufo', scale: 1.7, tint: 0x451a2b }
        ];

        const pipeGfx = this.add.graphics().setDepth(6);
        for (let i = 0; i < this.pipes.length; i++)
        {
            const p = this.pipes[i];
            //  Pipe body & shaded rim
            pipeGfx.fillStyle(0x16a34a, 1);
            pipeGfx.fillRect(p.x - 36, 362, 72, 110);
            pipeGfx.fillStyle(0x4ade80, 0.85);
            pipeGfx.fillRect(p.x - 24, 362, 14, 110);
            pipeGfx.fillStyle(0x15803d, 1);
            pipeGfx.fillRect(p.x + 14, 362, 22, 110);

            pipeGfx.fillStyle(0x22c55e, 1);
            pipeGfx.fillRect(p.x - 44, 340, 88, 24);
            pipeGfx.fillStyle(0x86efac, 0.9);
            pipeGfx.fillRect(p.x - 30, 342, 14, 20);
            pipeGfx.lineStyle(3, 0x052e16, 1);
            pipeGfx.strokeRect(p.x - 44, 340, 88, 24);
            pipeGfx.strokeRect(p.x - 36, 364, 72, 108);

            //  Label & destination theme icon
            this.add.text(p.x, 272, p.label, {
                fontFamily: 'monospace',
                fontSize: '18px',
                fontStyle: 'bold',
                color: '#fde047',
                stroke: '#0a1020',
                strokeThickness: 4
            }).setOrigin(0.5).setDepth(7);

            this.add.image(p.x, 232, p.icon).setScale(p.scale).setDepth(7);

            const hit = this.add.rectangle(p.x, 385, 96, 150, 0xffffff, 0)
                .setDepth(12).setInteractive({ useHandCursor: true });
            hit.on('pointerdown', () =>
            {
                this.manual = true;
                this.warpIntoPipe(i);
            });
        }

        this.add.text(400, 186, 'WELCOME TO WARP ZONE!', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#0a1020',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(8);

        if (!this.anims.exists('dude-left'))
        {
            this.anims.create({
                key: 'dude-left',
                frames: this.anims.generateFrameNumbers('player', { start: 0, end: 3 }),
                frameRate: 10,
                repeat: -1
            });
            this.anims.create({
                key: 'dude-turn',
                frames: [ { key: 'player', frame: 4 } ],
                frameRate: 20
            });
            this.anims.create({
                key: 'dude-right',
                frames: this.anims.generateFrameNumbers('player', { start: 5, end: 8 }),
                frameRate: 10,
                repeat: -1
            });
        }

        //  Player sits at depth 4 so sliding down into the depth-6 pipe clips cleanly!
        this.player = this.add.sprite(400, 310, 'player', 4).setScale(1.25).setDepth(4);

        this.sparkles = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green', 'white' ],
            speed: { min: 45, max: 160 },
            scale: { start: 0.45, end: 0 },
            lifespan: 520,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(14);

        this.warpBanner = this.add.text(400, 512, '', {
            fontFamily: 'Arial',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#4ade80',
            backgroundColor: '#07101ef0',
            padding: { x: 16, y: 6 }
        }).setOrigin(0.5).setDepth(15).setAlpha(0);

        //  Header & Footer
        this.add.text(400, 26, 'Warp Zones', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#081020',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.add.text(400, 572, 'Click any green Warp Pipe (or press 4, 6, 8) to skip straight ahead to that World', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#f8fafc',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.input.keyboard.on('keydown-FOUR', () => { this.manual = true; this.warpIntoPipe(0); });
        this.input.keyboard.on('keydown-SIX', () => { this.manual = true; this.warpIntoPipe(1); });
        this.input.keyboard.on('keydown-EIGHT', () => { this.manual = true; this.warpIntoPipe(2); });

        this.manual = false;
        this.warping = false;
        this.demoIdx = 1;

        //  Auto-demo: warp straight down World 6 pipe right away so arc & pipe descent show by ~700ms!
        this.warpIntoPipe(1, true);
    }

    drawSkipArc (targetWorld)
    {
        const g = this.timelineGfx;
        g.clear();
        const x1 = this.worldX[0];
        const x2 = this.worldX[targetWorld - 1];

        g.lineStyle(3, 0x475569, 0.8);
        g.lineBetween(this.worldX[0], 108, this.worldX[7], 108);

        //  Glowing parabolic skip arc jumping over skipped worlds
        g.lineStyle(4, 0xfbbf24, 1);
        g.beginPath();
        for (let i = 0; i <= 24; i++)
        {
            const t = i / 24;
            const px = Phaser.Math.Linear(x1, x2, t);
            const py = 108 - Math.sin(t * Math.PI) * 44;
            if (i === 0) g.moveTo(px, py);
            else g.lineTo(px, py);
        }
        g.strokePath();

        g.fillStyle(0x4ade80, 1);
        g.fillCircle(x2, 108, 17);
    }

    warpIntoPipe (idx, instant = false)
    {
        if (this.warping) return;
        this.warping = true;
        const p = this.pipes[idx];
        const skipped = p.world - 2;

        this.drawSkipArc(p.world);
        this.warpBanner.setText(`WARPING TO WORLD ${p.world}-1! (SKIPPED ${skipped} WORLDS)`).setAlpha(1);

        const startDescent = () =>
        {
            this.player.setPosition(p.x, 310);
            this.player.anims.play('dude-turn', true);

            //  Pause briefly atop pipe, then slide smoothly down into it
            this.tweens.add({
                targets: this.player,
                y: 392,
                delay: 220,
                duration: 700,
                ease: 'Sine.In',
                onStart: () => this.sparkles.explode(16, p.x, 342),
                onComplete: () =>
                {
                    this.bg.setTint(p.tint);
                    this.sparkles.explode(22, p.x, 342);
                    this.time.delayedCall(950, () =>
                    {
                        this.warping = false;
                        if (!this.manual)
                        {
                            this.demoIdx = (this.demoIdx + 1) % this.pipes.length;
                            this.warpIntoPipe(this.demoIdx);
                        }
                    });
                }
            });
        };

        const dx = p.x - this.player.x;
        if (instant || Math.abs(dx) < 8)
        {
            startDescent();
        }
        else
        {
            const startX = this.player.x;
            this.player.setPosition(startX, 310);
            this.player.anims.play(dx < 0 ? 'dude-left' : 'dude-right', true);
            this.tweens.addCounter({
                from: 0,
                to: 1,
                duration: 420,
                ease: 'Sine.InOut',
                onUpdate: (tween) =>
                {
                    const t = tween.getValue();
                    this.player.x = Phaser.Math.Linear(startX, p.x, t);
                    this.player.y = 310 - Math.sin(t * Math.PI) * 52;
                },
                onComplete: startDescent
            });
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#11182c',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
