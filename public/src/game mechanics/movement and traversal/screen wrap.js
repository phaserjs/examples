class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('stars', 'assets/skies/starfield.png');
        this.load.image('ship', 'assets/sprites/shmup-ship2.png');
        this.load.image('ufo', 'assets/sprites/ufo.png');
        this.load.image('orb', 'assets/sprites/orb-blue.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.tileSprite(400, 300, 800, 600, 'stars');

        //  Wrapped playfield bounds inset slightly so portal edges are prominently visible
        this.bounds = { left: 54, right: 746, top: 88, bottom: 524 };
        this.bw = this.bounds.right - this.bounds.left;
        this.bh = this.bounds.bottom - this.bounds.top;

        this.portalGfx = this.add.graphics();
        this.edgeFlash = 0;

        //  Drifting background UFOs that also wrap seamlessly across boundaries
        this.drifters = [];
        const seeds = [
            { x: 180, y: 175, vx: 95, vy: 35, key: 'ufo', scale: 1.35 },
            { x: 560, y: 420, vx: -115, vy: 50, key: 'ufo', scale: 1.35 },
            { x: 340, y: 470, vx: 70, vy: -80, key: 'orb', scale: 1.15 },
            { x: 670, y: 205, vx: 110, vy: -45, key: 'orb', scale: 1.15 }
        ];
        for (const s of seeds)
        {
            const spr = this.add.image(s.x, s.y, s.key).setScale(s.scale);
            this.drifters.push({ spr, vx: s.vx, vy: s.vy });
        }

        //  Warp trail particles
        this.flares = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'yellow' ],
            speed: { min: 20, max: 70 },
            scale: { start: 0.28, end: 0 },
            lifespan: 360,
            blendMode: 'ADD',
            emitting: false
        });

        //  Player ship + mirror ghost clones to render seamless edge split while wrapping!
        this.ship = this.add.sprite(670, 306, 'ship').setScale(1.65);
        this.ghosts = [
            this.add.image(0, 0, 'ship').setScale(1.65).setAlpha(0.85),
            this.add.image(0, 0, 'ship').setScale(1.65).setAlpha(0.85)
        ];

        //  Mask ships/drifters cleanly to the wrap viewport
        const maskShape = this.make.graphics();
        maskShape.fillStyle(0xffffff);
        maskShape.fillRect(this.bounds.left, this.bounds.top, this.bw, this.bh);
        const mask = maskShape.createGeometryMask();
        this.ship.setMask(mask);
        this.ghosts.forEach((g) => g.setMask(mask));
        this.drifters.forEach((d) => d.spr.setMask(mask));

        //  Header & HUD
        this.add.text(400, 28, 'Screen Wrap', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.statusText = this.add.text(400, 62, 'WRAPS: 0  |  EXIT RIGHT → ENTER LEFT', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#66e0ff',
            backgroundColor: '#0b1426cc',
            padding: { x: 10, y: 3 }
        }).setOrigin(0.5);

        this.add.text(400, 566, 'ARROW KEYS / WASD to fly in any direction across all four wrap-around edges', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Controls & movement state
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');
        this.vx = 215;
        this.vy = 0;
        this.wraps = 0;
        this.manual = false;
        this.trailTimer = 0;

        this.input.keyboard.on('keydown', () =>
        {
            this.manual = true;
        });
    }

    drawPortalFrame ()
    {
        const b = this.bounds;
        const g = this.portalGfx;
        g.clear();

        //  Subtle boundary frame
        g.lineStyle(2, 0x334155, 0.85);
        g.strokeRect(b.left, b.top, this.bw, this.bh);

        //  Glowing dashed cyan vertical wrap portals (left <-> right)
        const boost = 0.65 + this.edgeFlash * 0.35;
        const lw = 3 + this.edgeFlash * 3;
        g.lineStyle(lw, 0x44eeff, boost);
        for (let y = b.top + 8; y < b.bottom - 8; y += 22)
        {
            g.lineBetween(b.left, y, b.left, Math.min(y + 12, b.bottom));
            g.lineBetween(b.right, y, b.right, Math.min(y + 12, b.bottom));
        }

        //  Glowing dashed magenta horizontal wrap portals (top <-> bottom)
        g.lineStyle(2.5, 0xe879f9, 0.75);
        for (let x = b.left + 8; x < b.right - 8; x += 24)
        {
            g.lineBetween(x, b.top, Math.min(x + 12, b.right), b.top);
            g.lineBetween(x, b.bottom, Math.min(x + 12, b.right), b.bottom);
        }
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const b = this.bounds;

        if (this.edgeFlash > 0)
        {
            this.edgeFlash = Math.max(0, this.edgeFlash - dt * 2.4);
        }

        if (this.manual)
        {
            const speed = 270;
            let dx = 0;
            let dy = 0;
            if (this.cursors.left.isDown || this.wasd.A.isDown) dx = -1;
            else if (this.cursors.right.isDown || this.wasd.D.isDown) dx = 1;
            if (this.cursors.up.isDown || this.wasd.W.isDown) dy = -1;
            else if (this.cursors.down.isDown || this.wasd.S.isDown) dy = 1;

            if (dx !== 0 || dy !== 0)
            {
                const len = Math.hypot(dx, dy);
                this.vx = (dx / len) * speed;
                this.vy = (dy / len) * speed;
            }
        }
        else
        {
            //  Auto-demo: steady horizontal glide so ship straddles right/left portal right at ~700ms!
            this.vy = Math.sin(time * 0.0014) * 35;
        }

        this.ship.x += this.vx * dt;
        this.ship.y += this.vy * dt;
        this.ship.rotation = Math.atan2(this.vy, this.vx);

        //  Screen wrap coordinates cleanly around the playfield
        let wrapped = false;
        let wrapNote = '';
        if (this.ship.x > b.right)
        {
            this.ship.x -= this.bw;
            wrapped = true;
            wrapNote = 'RIGHT → LEFT';
        }
        else if (this.ship.x < b.left)
        {
            this.ship.x += this.bw;
            wrapped = true;
            wrapNote = 'LEFT → RIGHT';
        }
        if (this.ship.y > b.bottom)
        {
            this.ship.y -= this.bh;
            wrapped = true;
            wrapNote = 'BOTTOM → TOP';
        }
        else if (this.ship.y < b.top)
        {
            this.ship.y += this.bh;
            wrapped = true;
            wrapNote = 'TOP → BOTTOM';
        }

        if (wrapped)
        {
            this.wraps++;
            this.edgeFlash = 1;
            this.flares.explode(10, this.ship.x, this.ship.y);
            this.statusText.setText(`WRAPS: ${this.wraps}  |  WRAPPED ${wrapNote}`);
        }

        //  Position mirror ghosts so crossing any edge renders simultaneously on both sides
        const gx = this.ship.x > (b.left + b.right) * 0.5 ? this.ship.x - this.bw : this.ship.x + this.bw;
        const gy = this.ship.y > (b.top + b.bottom) * 0.5 ? this.ship.y - this.bh : this.ship.y + this.bh;
        this.ghosts[0].setPosition(gx, this.ship.y).setRotation(this.ship.rotation);
        this.ghosts[1].setPosition(this.ship.x, gy).setRotation(this.ship.rotation);

        //  Wrap background drifters too
        for (const d of this.drifters)
        {
            d.spr.x = Phaser.Math.Wrap(d.spr.x + d.vx * dt, b.left, b.right);
            d.spr.y = Phaser.Math.Wrap(d.spr.y + d.vy * dt, b.top, b.bottom);
        }

        this.trailTimer += delta;
        if (this.trailTimer > 45)
        {
            this.trailTimer = 0;
            this.flares.emitParticleAt(
                this.ship.x - Math.cos(this.ship.rotation) * 26,
                this.ship.y - Math.sin(this.ship.rotation) * 26,
                1
            );
        }

        this.drawPortalFrame();
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#090d1a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
