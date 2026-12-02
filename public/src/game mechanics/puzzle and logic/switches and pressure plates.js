class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.image('block', 'assets/sprites/block.png');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.spritesheet('player', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setDisplaySize(800, 600).setTint(0x64748b);

        //  Stone floor segments & conduit trench
        for (let x = 25; x < 800; x += 50)
        {
            this.add.image(x, 425, 'block').setDisplaySize(50, 50).setTint(0x475569).setDepth(2);
        }
        this.add.rectangle(400, 505, 800, 120, 0x0b1120, 0.92).setDepth(1);

        //  Pressure plate assembly
        this.plateX = 270;
        this.add.rectangle(this.plateX, 402, 76, 10, 0x334155).setDepth(4);
        this.platePad = this.add.rectangle(this.plateX, 394, 62, 12, 0xf97316).setStrokeStyle(2, 0xffffff).setDepth(5);
        this.add.text(this.plateX, 314, 'PRESSURE PLATE', {
            fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#fde047',
            backgroundColor: '#0f172acc', padding: { x: 6, y: 2 }
        }).setOrigin(0.5).setDepth(6);

        //  Distant timed energy gate
        this.gateX = 630;
        this.add.rectangle(this.gateX, 198, 54, 18, 0x334155).setStrokeStyle(2, 0x94a3b8).setDepth(6);
        this.gateDoor = this.add.rectangle(this.gateX, 302, 28, 194, 0x38bdf8, 0.9)
            .setStrokeStyle(3, 0xe0f2fe).setDepth(5);
        this.add.text(this.gateX, 174, 'TIMED GATE', {
            fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#38bdf8',
            backgroundColor: '#0f172acc', padding: { x: 6, y: 2 }
        }).setOrigin(0.5).setDepth(6);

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

        //  Pushable weighted crate to hold the switch permanently
        this.crate = this.add.image(145, 372, 'crate').setDisplaySize(54, 54).setDepth(7);
        this.groundY = 368;
        this.player = this.add.sprite(252, this.groundY, 'player', 4).setScale(1.35).setDepth(8);
        this.vy = 0;
        this.onGround = true;

        this.wireGfx = this.add.graphics().setDepth(10);

        this.burst = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'blue' ],
            speed: { min: 40, max: 130 },
            scale: { start: 0.35, end: 0 },
            lifespan: 420,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(14);

        this.add.text(400, 28, 'Switches & Pressure Plates', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#0b1020', strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.statusText = this.add.text(400, 74, '', {
            fontFamily: 'monospace', fontSize: '15px', fontStyle: 'bold', color: '#4ade80',
            backgroundColor: '#0b1120cc', padding: { x: 12, y: 5 }
        }).setOrigin(0.5).setDepth(20);

        this.add.text(400, 568, 'Arrows / WASD: Step on plate to open gate — Jump (Up / W / Space) over crate to push it onto the plate!', {
            fontFamily: 'Arial', fontSize: '14px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,D,SPACE');

        this.manual = false;
        this.gateTimer = 0;
        this.gateOpenRatio = 0;
        this.wasPressed = false;
        this.demoPhase = 0;
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        let vx = 0;

        const jump = this.cursors.up.isDown || this.wasd.W.isDown || this.wasd.SPACE.isDown;

        if (this.cursors.left.isDown || this.wasd.A.isDown) { this.manual = true; vx = -210; }
        else if (this.cursors.right.isDown || this.wasd.D.isDown) { this.manual = true; vx = 210; }
        else if (jump) { this.manual = true; }
        else if (!this.manual)
        {
            //  Auto-demo: step onto plate, hold briefly so gate opens, dash through, then loop
            if (this.demoPhase === 0)
            {
                vx = 180;
                if (this.player.x >= this.plateX) { vx = 0; this.demoPhase = 1; this.demoWait = 900; }
            }
            else if (this.demoPhase === 1)
            {
                this.demoWait -= delta;
                if (this.demoWait <= 0) this.demoPhase = 2;
            }
            else if (this.demoPhase === 2)
            {
                vx = 230;
                if (this.player.x >= 725) { this.demoPhase = 3; this.demoWait = 900; }
            }
            else
            {
                this.demoWait -= delta;
                if (this.demoWait <= 0) { this.player.x = 205; this.demoPhase = 0; }
            }
        }

        if (jump && this.onGround)
        {
            this.vy = -460;
            this.onGround = false;
        }

        if (vx < 0)
        {
            this.player.anims.play('dude-left', true);
        }
        else if (vx > 0)
        {
            this.player.anims.play('dude-right', true);
        }
        else
        {
            this.player.anims.play('dude-turn');
        }

        if (vx !== 0)
        {
            let nx = Phaser.Math.Clamp(this.player.x + vx * dt, 45, 755);

            //  Push crate when colliding with it at floor level
            if (this.player.y > 336 && Math.abs(nx - this.crate.x) < 42)
            {
                const dir = nx < this.crate.x ? 1 : -1;
                const ncx = Phaser.Math.Clamp(this.crate.x + dir * Math.abs(vx) * dt * 0.75, 90, 560);
                this.crate.x = ncx;
                nx = this.crate.x - dir * 42;
            }

            //  Block player if gate is mostly shut
            if (this.gateOpenRatio < 0.55 && Math.abs(nx - this.gateX) < 32)
            {
                nx = this.player.x;
            }
            this.player.x = nx;
        }

        //  Gravity & landing on crate or stone floor
        this.vy += 1150 * dt;
        this.player.y += this.vy * dt;
        this.onGround = false;

        const crateTopY = 313;
        if (this.vy >= 0 && Math.abs(this.player.x - this.crate.x) < 36 && this.player.y >= crateTopY && this.player.y <= crateTopY + 24)
        {
            this.player.y = crateTopY;
            this.vy = 0;
            this.onGround = true;
        }
        else if (this.player.y >= this.groundY)
        {
            this.player.y = this.groundY;
            this.vy = 0;
            this.onGround = true;
        }

        const playerOn = Math.abs(this.player.x - this.plateX) < 36 && this.player.y >= this.groundY - 10;
        const crateOn = Math.abs(this.crate.x - this.plateX) < 38;
        const pressed = playerOn || crateOn;

        if (pressed)
        {
            if (!this.wasPressed) this.burst.explode(14, this.plateX, 392);
            this.gateTimer = 3.2;
        }
        else if (this.gateTimer > 0)
        {
            this.gateTimer = Math.max(0, this.gateTimer - dt);
        }
        this.wasPressed = pressed;

        //  Animate pressure plate & distant gate height
        this.platePad.y = pressed ? 399 : 393;
        this.platePad.setFillStyle(pressed ? 0x4ade80 : 0xf97316);

        const targetOpen = this.gateTimer > 0 ? 1 : 0;
        this.gateOpenRatio = Phaser.Math.Linear(this.gateOpenRatio, targetOpen, 0.14);
        const h = Phaser.Math.Linear(194, 18, this.gateOpenRatio);
        this.gateDoor.setDisplaySize(28, h);
        this.gateDoor.y = 207 + h / 2;

        //  Draw under-floor signal conduit & traveling energy pulse
        const g = this.wireGfx;
        g.clear();
        const active = this.gateTimer > 0;
        g.lineStyle(5, active ? 0x22c55e : 0x334155, 1);
        g.beginPath();
        g.moveTo(this.plateX, 405);
        g.lineTo(this.plateX, 488);
        g.lineTo(this.gateX, 488);
        g.lineTo(this.gateX, 405);
        g.strokePath();

        if (active)
        {
            const p = (time * 0.0014) % 1;
            const px = Phaser.Math.Linear(this.plateX, this.gateX, p);
            g.fillStyle(0xbef264, 1);
            g.fillCircle(px, 488, 7);
            g.fillStyle(0x4ade80, 0.4);
            g.fillCircle(px, 488, 13);
        }

        //  Countdown bar below gate
        g.fillStyle(0x1e293b, 1);
        g.fillRect(580, 512, 100, 10);
        g.fillStyle(pressed ? 0x4ade80 : 0x38bdf8, 1);
        g.fillRect(580, 512, 100 * (this.gateTimer / 3.2), 10);

        this.statusText.setText(crateOn
            ? 'PLATE HELD BY CRATE — GATE LOCKED OPEN'
            : active ? `CIRCUIT ACTIVE — GATE OPEN (${this.gateTimer.toFixed(1)}s)` : 'STEP ON PLATE TO POWER REMOTE GATE');
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b1020',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
