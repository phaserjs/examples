//  Tanks
//
//  An artillery game in the spirit of Tanx, QBASIC Gorillas and Scorched Earth. Aim the turret, set the power,
//  fire, follow the shell across the landscape and blow holes in it.
//
//  The landscape is a Canvas Texture. We read its pixels to find where the shell lands, and draw on its
//  canvas with the 'destination-out' composite operation to punch craters out of it.
//
//  Began as Phaser Coding Tips 1 and 2, January 2015.

class Example extends Phaser.Scene
{
    init (data)
    {
        //  The game plays itself until you press a key or click, and stays yours after a restart
        this.demo = (data.demo !== false);

        this.power = 300;
        this.shots = 0;
        this.ready = true;
    }

    preload ()
    {
        this.load.image('sky', 'assets/skies/sky4.png');
        this.load.bitmapFont('topaz', 'assets/fonts/bitmap/topaz.png', 'assets/fonts/bitmap/topaz.xml');
    }

    create ()
    {
        this.makeTextures();

        //  The sky stays put while the camera scrolls, and the mountains scroll slower than the land
        this.add.image(0, 0, 'sky').setOrigin(0).setScrollFactor(0);

        this.drawMountains(0.25, 0x8fb4dc, 300);
        this.drawMountains(0.5, 0x6f94c4, 360);

        //  The dotted path of the last shot, the shell and the targets all sit behind the land
        this.trail = this.add.graphics();

        this.shell = this.physics.add.image(0, 0, 'shell').disableBody(true, true);

        this.targets = this.physics.add.group({ allowGravity: false });

        //  The landscape is a Canvas Texture as big as the world. On a restart it already exists, so we draw over it
        this.land = this.textures.exists('land') ? this.textures.get('land') : this.textures.createCanvas('land', 1600, 600);
        this.pixel = new Phaser.Display.Color();

        this.drawLand();

        this.add.image(0, 0, 'land').setOrigin(0);

        //  The turret goes behind the tank, so the end of the barrel is hidden inside it
        this.turret = this.add.image(0, 0, 'turret').setOrigin(0, 0.5).setAngle(-45);
        this.tank = this.add.image(70, this.groundBelow(70, 0) + 2, 'tank').setOrigin(0.5, 1);
        this.flame = this.add.image(0, 0, 'flame').setOrigin(0, 0.5).setAlpha(0);
        this.tip = new Phaser.Math.Vector2();

        for (let i = 0; i < 6; i++)
        {
            const x = 420 + i * 220 + Phaser.Math.Between(-40, 40);

            this.targets.create(x, this.groundBelow(x, 0) + 2, 'target').setOrigin(0.5, 1);
        }

        //  Bursts of flame when a target goes, and of dirt when the land is hit
        this.burst = this.add.particles(0, 0, 'flame', {
            emitting: false, lifespan: 2000, gravityY: 200, alpha: { start: 1, end: 0 },
            speedX: { min: -120, max: 120 }, speedY: { min: -200, max: -100 }
        });

        this.dirt = this.add.particles(0, 0, 'speck', {
            emitting: false, lifespan: 900, gravityY: 400, speed: { min: 60, max: 220 }, angle: { min: 200, max: 340 }
        });

        this.physics.add.overlap(this.shell, this.targets, this.hitTarget, null, this);

        //  The world is two screens wide. The camera can't leave it, so it never shows the empty sky beyond
        const camera = this.cameras.main;

        camera.setBounds(0, 0, 1600, 600);

        camera.on('camerapancomplete', () =>
        {
            this.ready = true;

            if (this.demo)
            {
                this.time.delayedCall(400, () => this.demoShot());
            }
        });

        this.makeHud();

        //  Controls
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');

        this.input.keyboard.addKey('SPACE').on('down', () => this.fire());
        this.input.keyboard.addKey('R').on('down', () => this.scene.restart({ demo: false }));
        this.input.keyboard.on('keydown', () => this.stopDemo());

        this.input.on('pointerdown', () =>
        {
            this.stopDemo();
            this.fire();
        });

        this.input.on('pointermove', (pointer) =>
        {
            if (!this.demo && !this.shell.active)
            {
                const angle = Phaser.Math.Angle.Between(this.turret.x, this.turret.y, pointer.worldX, pointer.worldY);

                this.turret.setRotation(Phaser.Math.Clamp(angle, -Math.PI / 2, 0));
            }
        });

        if (this.demo)
        {
            this.time.delayedCall(100, () => this.demoShot());
        }
    }

    update (time, delta)
    {
        //  The turret rides on the tank, which can drop into a crater
        this.turret.setPosition(this.tank.x + 2, this.tank.y - 20);

        if (this.shell.active)
        {
            this.checkShell();
        }
        else if (!this.demo)
        {
            this.aim(delta / 1000);
        }

        this.hud.setText(`ANGLE ${Math.round(-this.turret.angle)}   POWER ${Math.round(this.power)}   SHOTS ${this.shots}   TARGETS ${this.targets.countActive()}`);
    }

    aim (dt)
    {
        const { up, down, left, right } = this.cursors;
        const { W, A, S, D } = this.wasd;

        //  The turret goes from -90 (straight up) to 0 (facing right)
        if (up.isDown || W.isDown)
        {
            this.turret.angle = Math.max(this.turret.angle - 60 * dt, -90);
        }
        else if (down.isDown || S.isDown)
        {
            this.turret.angle = Math.min(this.turret.angle + 60 * dt, 0);
        }

        if (left.isDown || A.isDown)
        {
            this.power = Math.max(this.power - 150 * dt, 100);
        }
        else if (right.isDown || D.isDown)
        {
            this.power = Math.min(this.power + 150 * dt, 600);
        }
    }

    fire ()
    {
        if (!this.ready)
        {
            return;
        }

        this.ready = false;
        this.shots++;

        //  The turret's origin is on its left edge, so its right-center is the end of the barrel, rotation included
        const tip = this.turret.getRightCenter(this.tip);

        this.flame.setPosition(tip.x, tip.y).setRotation(this.turret.rotation).setAlpha(1);

        this.tweens.add({ targets: this.flame, alpha: 0, duration: 150 });

        //  Launch the shell from the tip, along the barrel, as fast as the power says
        this.shell.enableBody(true, tip.x, tip.y, true, true);

        this.physics.velocityFromRotation(this.turret.rotation, this.power, this.shell.body.velocity);

        this.lastX = tip.x;
        this.lastY = tip.y;

        this.trail.clear().fillStyle(0xffffff, 0.7);
        this.trailFrame = 0;

        this.cameras.main.startFollow(this.shell, true, 0.1, 0.1);
    }

    checkShell ()
    {
        const x = this.shell.x;
        const y = this.shell.y;

        //  Off either side, or out of the bottom, and the shot is over. Above the top is fine: it'll come back down
        if (x < 0 || x >= 1600 || y >= 600)
        {
            this.endShot(1000);

            return;
        }

        //  Test every 2 pixels between where the shell was and where it is, so it can't skip over thin land
        const steps = Math.ceil(Phaser.Math.Distance.Between(this.lastX, this.lastY, x, y) / 2);

        for (let i = 1; i <= steps; i++)
        {
            const px = Phaser.Math.Linear(this.lastX, x, i / steps);
            const py = Phaser.Math.Linear(this.lastY, y, i / steps);

            if (this.isLand(px, py))
            {
                //  The color of the pixel it hit, so the dirt flies off in the right color
                this.dirt.setParticleTint(this.pixel.color);
                this.dirt.explode(24, px, py);

                this.detonate(px, py, 1000);

                return;
            }
        }

        //  A dot every third frame leaves a dotted line behind it
        if (++this.trailFrame % 3 === 0)
        {
            this.trail.fillRect(Math.floor(x), Math.floor(y), 2, 2);
        }

        this.lastX = x;
        this.lastY = y;
    }

    isLand (x, y)
    {
        x = Math.floor(x);
        y = Math.floor(y);

        //  getPixel can only read inside the texture, so check the bounds first
        if (x < 0 || x >= 1600 || y < 0 || y >= 600)
        {
            return false;
        }

        return this.land.getPixel(x, y, this.pixel).alpha > 0;
    }

    groundBelow (x, y)
    {
        //  Scan down from y to the first pixel of land. The bedrock means there always is one
        while (y < 600 && !this.isLand(x, y))
        {
            y++;
        }

        return y;
    }

    hitTarget (shell, target)
    {
        this.burst.explode(10, target.x, target.y - 14);

        target.disableBody(true, true);

        this.detonate(shell.x, shell.y, 2000);
    }

    detonate (x, y, delay)
    {
        this.shell.disableBody(true, true);

        this.punchHole(x, y);

        //  Anything left standing over the new crater drops into it
        this.targets.getMatching('active', true).forEach(target => this.settle(target));

        this.settle(this.tank);

        this.endShot(delay);
    }

    punchHole (x, y)
    {
        const ctx = this.land.context;

        //  'source-atop' only draws where there's land already, so this scorches the ground around the crater
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = '#3a2414';
        this.fillCircle(ctx, x, y, 26);

        //  'destination-out' removes whatever it draws over: the hole itself
        ctx.globalCompositeOperation = 'destination-out';
        this.fillCircle(ctx, x, y, 20);

        ctx.globalCompositeOperation = 'source-over';

        this.drawBedrock();

        //  Copy the canvas into the pixel data that getPixel reads, and upload it to the GPU. Once per hit
        this.land.update();
    }

    fillCircle (ctx, x, y, radius)
    {
        //  A circle made of 2 pixel strips, so its edge is as blocky as the rest of the art
        x = Math.round(x / 2) * 2;
        y = Math.round(y / 2) * 2;

        for (let dy = -radius; dy < radius; dy += 2)
        {
            const half = Math.round(Math.sqrt(radius * radius - (dy + 1) * (dy + 1)) / 2) * 2;

            ctx.fillRect(x - half, y + dy, half * 2, 2);
        }
    }

    settle (sprite)
    {
        //  Feet are sunk 2 pixels into the grass, so look from 2 pixels up and land 2 pixels in
        const ground = this.groundBelow(sprite.x, sprite.y - 2) + 2;

        if (ground > sprite.y)
        {
            this.tweens.add({ targets: sprite, y: ground, duration: 500, ease: 'Bounce.easeOut' });
        }
    }

    endShot (delay)
    {
        this.shell.disableBody(true, true);

        //  A pan pauses the camera's follow, but the follow would come back when the pan ends
        this.cameras.main.stopFollow();

        if (this.targets.countActive() === 0)
        {
            this.message.setText(`ALL TARGETS DOWN IN ${this.shots} SHOTS`).setVisible(true);

            this.time.delayedCall(3500, () => this.scene.restart({ demo: this.demo }));

            return;
        }

        //  Hold on the explosion for a moment, then pan back to the tank
        this.time.delayedCall(delay, () =>
        {
            this.cameras.main.pan(this.tank.x, 300, 1000, 'Quint.easeInOut');
        });
    }

    demoShot ()
    {
        if (!this.demo || !this.ready)
        {
            return;
        }

        const target = Phaser.Utils.Array.GetRandom(this.targets.getMatching('active', true));
        const angle = Phaser.Math.Between(40, 65);
        const rad = Phaser.Math.DegToRad(angle);
        const dx = target.x - this.turret.x;
        const dy = this.turret.y - (target.y - 14);
        const gravity = this.physics.world.gravity.y;

        //  The speed that carries a shell dx across and dy up at this angle, give or take 6% so it misses sometimes
        const drop = dx * Math.tan(rad) - dy;
        let power = 600;

        if (drop > 0)
        {
            power = Math.sqrt(gravity * dx * dx / (2 * Math.cos(rad) * Math.cos(rad) * drop)) * Phaser.Math.FloatBetween(0.94, 1.06);
        }

        this.tweens.add({ targets: this.turret, angle: -angle, duration: 700, ease: 'Sine.easeInOut' });

        this.tweens.add({
            targets: this,
            power: Phaser.Math.Clamp(power, 100, 600),
            duration: 700,
            ease: 'Sine.easeInOut',
            onComplete: () => this.fire()
        });
    }

    stopDemo ()
    {
        if (this.demo)
        {
            this.demo = false;
            this.tweens.killTweensOf([ this, this.turret ]);
            this.demoText.setVisible(false);
        }
    }

    drawLand ()
    {
        const ctx = this.land.context;

        //  Three sine waves at random offsets, added together, make the rolling hills
        const p1 = Phaser.Math.FloatBetween(0, Math.PI * 2);
        const p2 = Phaser.Math.FloatBetween(0, Math.PI * 2);
        const p3 = Phaser.Math.FloatBetween(0, Math.PI * 2);

        //  Drawn in this order, each over the last: color, how far below the surface it starts, how deep it goes
        const layers = [ [ '#5c3a21', 0, 600 ], [ '#4a2c19', 110, 600 ], [ '#7a4e2d', 0, 40 ], [ '#3f8f2f', 0, 8 ], [ '#8ed14f', 0, 2 ] ];

        ctx.clearRect(0, 0, 1600, 600);

        //  The land is drawn in strips 2 pixels wide, to match the chunky pixels of the art
        for (let x = 0; x < 1600; x += 2)
        {
            //  The first 140 pixels are flat, for the tank to sit on
            const hx = Math.max(x, 140);
            const height = 380 + Math.sin(hx * 0.004 + p1) * 80 + Math.sin(hx * 0.011 + p2) * 40 + Math.sin(hx * 0.031 + p3) * 14;
            const top = Math.round(height / 2) * 2;

            layers.forEach(([ color, from, depth ]) =>
            {
                ctx.fillStyle = color;
                ctx.fillRect(x, top + from, 2, depth);
            });

            //  A stone or two
            if (Math.random() < 0.5)
            {
                ctx.fillStyle = (Math.random() < 0.5) ? '#9a6a42' : '#3a2213';
                ctx.fillRect(x, Phaser.Math.Between(top + 12, 588), 2, 2);
            }
        }

        this.drawBedrock();

        //  Copy the new pixels into the texture's data, and to the GPU
        this.land.update();
    }

    drawBedrock ()
    {
        //  The bottom 8 pixels are bedrock. No shell gets through it, so nothing falls out of the world
        const ctx = this.land.context;

        ctx.fillStyle = '#3b3a44';
        ctx.fillRect(0, 592, 1600, 8);
    }

    drawMountains (scrollFactor, color, base)
    {
        const g = this.add.graphics().setScrollFactor(scrollFactor);
        const phase = Phaser.Math.FloatBetween(0, Math.PI * 2);

        g.fillStyle(color);

        //  Wide enough to fill the screen with the camera scrolled all the way right
        for (let x = 0; x < 800 + 800 * scrollFactor; x += 4)
        {
            const top = base + Math.round((Math.sin(x * 0.007 + phase) * 50 + Math.sin(x * 0.023 + phase * 2) * 16) / 4) * 4;

            g.fillRect(x, top, 4, 600 - top);
        }
    }

    makeTextures ()
    {
        //  Each texture is drawn from rectangles: [ color, x, y, width, height ]
        this.paint('tank', 44, 26, [
            [ 0x2b2f3a, 2, 16, 40, 10 ], [ 0x2b2f3a, 0, 18, 44, 6 ], [ 0x2b2f3a, 18, 0, 6, 2 ],
            [ 0x9aa3ad, 4, 18, 6, 6 ], [ 0x9aa3ad, 12, 18, 6, 6 ], [ 0x9aa3ad, 20, 18, 6, 6 ], [ 0x9aa3ad, 28, 18, 6, 6 ], [ 0x9aa3ad, 36, 18, 6, 6 ],
            [ 0x4f6d8f, 2, 10, 40, 6 ], [ 0x4f6d8f, 12, 2, 18, 8 ], [ 0x7d9dc4, 2, 10, 40, 2 ], [ 0x7d9dc4, 12, 2, 18, 2 ], [ 0xc0392b, 4, 12, 36, 2 ]
        ]);

        this.paint('turret', 26, 4, [ [ 0x2b2f3a, 0, 0, 26, 4 ], [ 0x7d9dc4, 0, 0, 22, 2 ] ]);

        this.paint('flame', 16, 12, [
            [ 0xff7a1a, 0, 4, 16, 4 ], [ 0xff7a1a, 2, 2, 10, 8 ], [ 0xff7a1a, 4, 0, 4, 12 ],
            [ 0xffd84a, 0, 4, 12, 4 ], [ 0xffd84a, 2, 2, 6, 8 ], [ 0xffffff, 0, 4, 6, 4 ]
        ]);

        this.paint('target', 16, 28, [
            [ 0x6b4a2b, 2, 12, 2, 16 ], [ 0x6b4a2b, 12, 12, 2, 16 ],
            [ 0xd62f2f, 4, 0, 8, 16 ], [ 0xd62f2f, 2, 2, 12, 12 ], [ 0xd62f2f, 0, 4, 16, 8 ], [ 0xffffff, 4, 2, 8, 12 ], [ 0xffffff, 2, 4, 12, 8 ],
            [ 0xd62f2f, 6, 4, 4, 8 ], [ 0xd62f2f, 4, 6, 8, 4 ], [ 0xffffff, 6, 6, 4, 4 ]
        ]);

        this.paint('shell', 4, 4, [ [ 0x1d1d22, 0, 0, 4, 4 ], [ 0x8a8a96, 0, 0, 2, 2 ] ]);

        //  A white speck for the dirt, tinted when it flies
        this.paint('speck', 4, 4, [ [ 0xffffff, 0, 0, 4, 4 ] ]);
    }

    paint (key, width, height, rects)
    {
        //  Textures outlive the Scene, so after a restart they're already there
        if (this.textures.exists(key))
        {
            return;
        }

        const g = this.make.graphics({ add: false });

        rects.forEach(([ color, x, y, w, h ]) => g.fillStyle(color).fillRect(x, y, w, h));

        g.generateTexture(key, width, height);
        g.destroy();
    }

    makeHud ()
    {
        this.add.bitmapText(400, 14, 'topaz', 'TANKS', 32).setOrigin(0.5, 0).setScrollFactor(0).setDropShadow(2, 2, 0x000000, 0.6);

        this.hud = this.add.bitmapText(400, 52, 'topaz', '', 16).setOrigin(0.5, 0).setScrollFactor(0).setDropShadow(2, 2, 0x000000, 0.6);

        this.demoText = this.add.bitmapText(400, 74, 'topaz', 'DEMO: PRESS A KEY OR CLICK TO PLAY', 16).setOrigin(0.5, 0).setScrollFactor(0).setTint(0xffe066).setDropShadow(2, 2, 0x000000, 0.6).setVisible(this.demo);

        this.message = this.add.bitmapText(400, 260, 'topaz', '', 32).setOrigin(0.5).setScrollFactor(0).setTint(0xffe066).setDropShadow(2, 2, 0x000000, 0.8).setVisible(false);

        this.add.bitmapText(400, 574, 'topaz', 'UP/DOWN OR MOUSE: AIM   LEFT/RIGHT: POWER   SPACE OR CLICK: FIRE   R: NEW LAND', 16).setOrigin(0.5).setScrollFactor(0).setDropShadow(2, 2, 0x000000, 0.8);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    parent: 'phaser-example',
    pixelArt: true,
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 200 }
        }
    },
    scene: Example
};

const game = new Phaser.Game(config);
