class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Moody nighttime stone alley & seamless floor deck
        this.add.image(400, 300, 'bg').setTint(0x2c3750);
        this.add.rectangle(400, 522, 800, 166, 0x0b101c, 0.94).setDepth(1);
        this.add.rectangle(400, 440, 800, 4, 0x475569).setDepth(2);

        this.beamGfx = this.add.graphics().setDepth(3);

        //  Three overhead hanging lamps (clickable to shoot out / toggle!)
        this.lamps = [ 160, 365, 570 ].map((x) =>
        {
            const lamp = { x, y: 112, on: true, halfW: 72 };
            this.add.rectangle(x, 82, 4, 52, 0x475569).setDepth(4);
            lamp.fixture = this.add.rectangle(x, lamp.y, 44, 14, 0x64748b)
                .setStrokeStyle(2, 0x94a3b8).setDepth(5).setInteractive({ useHandCursor: true });
            lamp.bulb = this.add.image(x, lamp.y + 8, 'flares', 'yellow')
                .setScale(0.55).setBlendMode('ADD').setDepth(6);

            lamp.fixture.on('pointerdown', () =>
            {
                lamp.on = !lamp.on;
                lamp.bulb.setVisible(lamp.on);
                this.redrawBeams();
            });
            return lamp;
        });

        for (const [ sx, txt ] of [ [ 62, 'SHADOW' ], [ 262, 'SHADOW' ], [ 468, 'SHADOW' ] ])
        {
            this.add.text(sx, 460, txt, {
                fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#7c8fa8'
            }).setOrigin(0.5).setDepth(4);
        }

        //  Sneaking assassin & watchful sentry on the far right
        this.playerGlow = this.add.ellipse(305, 436, 74, 20, 0xfacc15, 0.4).setDepth(4);
        this.player = this.add.image(305, 394, 'monsters', 'assassin').setScale(0.78).setDepth(6);
        this.guard = this.add.image(725, 396, 'monsters', 'guard').setScale(0.8).setFlipX(true).setDepth(6);
        this.guardAlert = this.add.text(725, 326, '!', {
            fontFamily: 'Arial', fontSize: '34px', fontStyle: 'bold',
            color: '#f87171', stroke: '#1f0909', strokeThickness: 6
        }).setOrigin(0.5).setDepth(10).setVisible(false);

        //  Header & Light Gem Visibility Meter (clear of all lamp fixtures)
        this.add.text(400, 26, 'Light & Shadow', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#070b14', strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.add.rectangle(684, 36, 204, 42, 0x0b1220, 0.94).setStrokeStyle(2, 0x475569).setDepth(19);
        this.gem = this.add.circle(602, 36, 10, 0x4ade80).setStrokeStyle(2, 0xffffff).setDepth(20);
        this.visLabel = this.add.text(622, 26, 'SHADOW — HIDDEN', {
            fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#4ade80'
        }).setOrigin(0, 0.5).setDepth(20);
        this.add.rectangle(698, 44, 152, 8, 0x1e293b).setDepth(20);
        this.visBar = this.add.rectangle(622, 44, 22, 8, 0x4ade80).setOrigin(0, 0.5).setDepth(21);

        this.add.text(400, 572, 'Left / Right or A / D to move through shadows  |  Click any overhead lamp to toggle it off', {
            fontFamily: 'Arial', fontSize: '14px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('A,D');
        this.manual = false;
        this.demoDir = 1;
        this.redrawBeams();
    }

    redrawBeams ()
    {
        this.beamGfx.clear();
        for (const lamp of this.lamps)
        {
            if (!lamp.on) continue;
            this.beamGfx.fillStyle(0xfef08a, 0.14).fillPoints([
                { x: lamp.x - 16, y: lamp.y + 8 }, { x: lamp.x + 16, y: lamp.y + 8 },
                { x: lamp.x + lamp.halfW + 24, y: 446 }, { x: lamp.x - lamp.halfW - 24, y: 446 }
            ], true);
            this.beamGfx.fillStyle(0xfacc15, 0.24).fillPoints([
                { x: lamp.x - 10, y: lamp.y + 8 }, { x: lamp.x + 10, y: lamp.y + 8 },
                { x: lamp.x + lamp.halfW - 8, y: 442 }, { x: lamp.x - lamp.halfW + 8, y: 442 }
            ], true);
            this.beamGfx.fillStyle(0xfef08a, 0.3).fillEllipse(lamp.x, 440, lamp.halfW * 2.1, 24);
        }
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        let dir = 0;
        if (this.cursors.left.isDown || this.keys.A.isDown) dir = -1;
        else if (this.cursors.right.isDown || this.keys.D.isDown) dir = 1;

        if (dir !== 0) this.manual = true;
        else if (!this.manual)
        {
            dir = this.demoDir;
            if (this.player.x > 615) this.demoDir = -1;
            if (this.player.x < 75) this.demoDir = 1;
        }

        if (dir !== 0)
        {
            this.player.x = Phaser.Math.Clamp(this.player.x + dir * (this.manual ? 190 : 95) * dt, 60, 645);
            this.player.setFlipX(dir < 0);
            this.player.y = 394 - Math.abs(Math.sin(time * 0.008)) * 5;
        }

        //  Calculate light exposure from active overhead lamps
        let exposure = 0;
        for (const lamp of this.lamps)
        {
            if (!lamp.on) continue;
            const dist = Math.abs(this.player.x - lamp.x);
            if (dist < lamp.halfW + 16)
            {
                exposure = Math.max(exposure, Phaser.Math.Clamp(1 - (dist - 24) / lamp.halfW, 0, 1));
            }
        }

        const exposed = exposure > 0.45;
        this.playerGlow.setPosition(this.player.x, 438).setAlpha(exposure * 0.55);
        this.visBar.width = 16 + exposure * 136;

        if (exposed)
        {
            this.player.clearTint().setAlpha(1);
            this.gem.setFillStyle(0xf87171);
            this.visBar.setFillStyle(0xf87171);
            this.visLabel.setText('LIT — EXPOSED!').setColor('#f87171');
            this.guardAlert.setVisible(true);
        }
        else
        {
            this.player.setTint(0x64748b).setAlpha(0.42 + exposure * 0.5);
            this.gem.setFillStyle(0x4ade80);
            this.visBar.setFillStyle(0x4ade80);
            this.visLabel.setText('SHADOW — HIDDEN').setColor('#4ade80');
            this.guardAlert.setVisible(false);
        }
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
