class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/cavern1.png');
        this.load.image('block', 'assets/sprites/block.png');
        this.load.spritesheet('player', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('star', 'assets/sprites/star.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x6b5b73);

        //  Corridor stone ceiling & floor
        for (let x = 25; x < 800; x += 50)
        {
            this.add.image(x, 455, 'block').setDisplaySize(50, 50).setTint(0x475569);
            this.add.image(x, 155, 'block').setDisplaySize(50, 50).setTint(0x334155);
        }
        this.add.rectangle(400, 305, 800, 250, 0x0f172a, 0.55);

        this.add.text(400, 28, 'Keys & Locked Doors', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#0c0a15', strokeThickness: 5
        }).setOrigin(0.5);

        this.hudGfx = this.add.graphics().setDepth(15);
        this.hudText = this.add.text(400, 82, '', {
            fontFamily: 'monospace', fontSize: '15px', fontStyle: 'bold', color: '#fde047'
        }).setOrigin(0.5).setDepth(16);

        this.toast = this.add.text(400, 200, '', {
            fontFamily: 'Arial', fontSize: '18px', fontStyle: 'bold',
            color: '#fef08a', stroke: '#000000', strokeThickness: 5
        }).setOrigin(0.5).setDepth(20).setAlpha(0);

        const resetBtn = this.add.text(748, 28, 'Reset', {
            fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold',
            color: '#ffffff', backgroundColor: '#b45309', padding: { x: 10, y: 5 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(20);
        resetBtn.on('pointerdown', () => { this.manual = true; this.resetRoom(); });

        this.add.text(400, 568, 'Left / Right (or A / D) to collect color-coded keys and unlock matching doors', {
            fontFamily: 'Arial', fontSize: '14px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.burst = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'white' ],
            speed: { min: 50, max: 160 },
            scale: { start: 0.45, end: 0 },
            lifespan: 500,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(18);

        //  Key & door definitions
        this.defs = [
            { id: 'gold', label: 'GOLD', color: 0xfacc15, keyX: 190, doorX: 350 },
            { id: 'cyan', label: 'CYAN', color: 0x38bdf8, keyX: 470, doorX: 600 }
        ];

        this.keys = [];
        this.doors = [];
        for (const d of this.defs)
        {
            const keyCont = this.makeKeySprite(d.keyX, 395, d.color);
            this.keys.push({ ...d, spr: keyCont, collected: false });

            const doorFrame = this.add.rectangle(d.doorX, 305, 36, 250, 0x1e293b).setStrokeStyle(3, 0x64748b).setDepth(4);
            const panel = this.add.rectangle(d.doorX, 330, 26, 200, d.color).setStrokeStyle(3, 0xffffff).setDepth(5);
            const keyhole = this.add.circle(d.doorX, 330, 7, 0x0f172a).setDepth(6);
            const tag = this.add.text(d.doorX, 200, d.label, {
                fontFamily: 'monospace', fontSize: '11px', fontStyle: 'bold', color: '#ffffff',
                backgroundColor: '#0f172acc', padding: { x: 4, y: 2 }
            }).setOrigin(0.5).setDepth(7);
            this.doors.push({ ...d, frame: doorFrame, panel, keyhole, tag, open: false });
        }

        this.treasure = this.add.image(725, 388, 'star').setScale(0.55).setDepth(6);
        this.tweens.add({ targets: this.treasure, y: 376, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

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

        this.player = this.add.sprite(110, 396, 'player', 4).setScale(1.35).setDepth(10);
        this.facing = 1;
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('A,D');

        this.manual = false;
        this.won = false;
        this.resetRoom();
        //  Start with Gold Key collected and approaching the Gold Door so unlocking happens right on screen
        this.keys[0].collected = true;
        this.keys[0].spr.setPosition(232, 352).setScale(0.75);
        this.player.x = 264;
        this.refreshHud();
    }

    makeKeySprite (x, y, color)
    {
        const g = this.add.graphics();
        g.lineStyle(4, color, 1);
        g.strokeCircle(-10, 0, 8);
        g.fillStyle(color, 1);
        g.fillRect(-2, -2, 20, 5);
        g.fillRect(10, 3, 4, 6);
        g.fillRect(15, 3, 4, 8);
        return this.add.container(x, y, [ g ]).setDepth(9);
    }

    resetRoom ()
    {
        this.player.setPosition(85, 396).anims.play('dude-turn');
        this.facing = 1;
        this.won = false;
        this.treasure.setVisible(true);

        this.keys.forEach((k) =>
        {
            k.collected = false;
            k.spr.setPosition(k.keyX, 395).setScale(1).setVisible(true);
        });
        this.doors.forEach((d) =>
        {
            d.open = false;
            d.panel.setPosition(d.doorX, 330).setDisplaySize(26, 200);
            d.keyhole.setVisible(true);
        });
        this.refreshHud();
    }

    showToast (msg, color = '#fef08a')
    {
        this.toast.setText(msg).setColor(color).setAlpha(1).setY(230);
        this.tweens.killTweensOf(this.toast);
        this.tweens.add({ targets: this.toast, y: 195, alpha: 0, duration: 950, ease: 'Quad.easeOut' });
    }

    refreshHud ()
    {
        const held = this.keys.filter((k) => k.collected).map((k) => k.label);
        this.hudText.setText(this.won
            ? 'TREASURE CLAIMED! ALL LOCKS CLEARED'
            : `KEYRING: ${held.length ? held.join(' + ') : 'EMPTY'}   |   GOAL: REACH THE STAR`);
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        let vx = 0;

        if (this.cursors.left.isDown || this.wasd.A.isDown) { this.manual = true; vx = -220; }
        else if (this.cursors.right.isDown || this.wasd.D.isDown) { this.manual = true; vx = 220; }
        else if (!this.manual && !this.won) { vx = 185; }

        if (vx < 0)
        {
            this.facing = -1;
            this.player.anims.play('dude-left', true);
        }
        else if (vx > 0)
        {
            this.facing = 1;
            this.player.anims.play('dude-right', true);
        }
        else
        {
            this.player.anims.play('dude-turn');
        }

        if (vx !== 0)
        {
            let nx = Phaser.Math.Clamp(this.player.x + vx * dt, 40, 755);

            //  Check locked doors
            for (const door of this.doors)
            {
                if (!door.open && Math.abs(nx - door.doorX) < 34)
                {
                    const key = this.keys.find((k) => k.id === door.id);
                    if (key.collected)
                    {
                        door.open = true;
                        door.keyhole.setVisible(false);
                        this.burst.explode(20, door.doorX, 340);
                        this.showToast(`${door.label} DOOR UNLOCKED!`, '#4ade80');
                        this.tweens.add({ targets: door.panel, y: 195, displayHeight: 24, duration: 360, ease: 'Quad.easeOut' });
                    }
                    else
                    {
                        nx = this.player.x;
                        if (this.toast.alpha < 0.2) this.showToast(`LOCKED — NEED ${door.label} KEY!`, '#fb7185');
                    }
                }
            }
            this.player.x = nx;
        }

        //  Collect keys & trail collected keys behind player
        let trailIdx = 0;
        for (const key of this.keys)
        {
            if (!key.collected)
            {
                key.spr.y = 392 + Math.sin(time * 0.005 + key.keyX) * 6;
                if (Math.abs(this.player.x - key.keyX) < 28)
                {
                    key.collected = true;
                    this.burst.explode(16, key.keyX, 392);
                    this.showToast(`COLLECTED ${key.label} KEY!`, '#fde047');
                    this.refreshHud();
                }
            }
            else
            {
                trailIdx++;
                const tx = this.player.x - this.facing * 30 * trailIdx;
                key.spr.x = Phaser.Math.Linear(key.spr.x, tx, 0.14);
                key.spr.y = Phaser.Math.Linear(key.spr.y, 350 + Math.sin(time * 0.007 + trailIdx) * 5, 0.14);
                key.spr.setScale(0.75);
            }
        }

        //  Check treasure pickup
        if (!this.won && Math.abs(this.player.x - this.treasure.x) < 34)
        {
            this.won = true;
            this.treasure.setVisible(false);
            this.burst.explode(30, this.treasure.x, this.treasure.y);
            this.showToast('TREASURE UNLOCKED!', '#4ade80');
            this.refreshHud();
            if (!this.manual)
            {
                this.time.delayedCall(1500, () => { if (!this.manual) this.resetRoom(); });
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#120d1c',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
