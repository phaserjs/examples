class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('grass', 'assets/skies/grass.jpg');
        this.load.spritesheet('player', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('star', 'assets/sprites/star.png');
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.image('mushroom', 'assets/sprites/mushroom2.png');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.image('heart', 'assets/sprites/heart.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.worldW = 2400;
        this.worldH = 1800;

        //  Seamless 2400x1800 open terrain
        this.add.tileSprite(1200, 900, this.worldW, this.worldH, 'grass').setTint(0x699e63);

        const g = this.add.graphics();
        //  Distinct connected biomes the player can visit in any order
        g.fillStyle(0x1d4ed8, 0.72);
        g.fillEllipse(560, 470, 480, 320); // Crystal Lake
        g.fillStyle(0x14532d, 0.6);
        g.fillCircle(1840, 470, 290); // Whisper Woods
        g.fillStyle(0xc29552, 0.78);
        g.fillEllipse(620, 1340, 520, 320); // Sun Dunes
        g.fillStyle(0x475569, 0.78);
        g.fillCircle(1840, 1320, 280); // Iron Peaks

        //  Subtle world grid so motion across the huge map feels crisp
        g.lineStyle(1, 0xffffff, 0.08);
        for (let x = 0; x <= this.worldW; x += 120) g.lineBetween(x, 0, x, this.worldH);
        for (let y = 0; y <= this.worldH; y += 120) g.lineBetween(0, y, this.worldW, y);

        this.landmarks = [
            { name: 'Central Camp', x: 1180, y: 880, key: 'crate', scale: 0.75, color: 0xfbbf24, found: true },
            { name: 'Crystal Lake', x: 560, y: 470, key: 'diamond', scale: 1.8, color: 0x38bdf8, found: false },
            { name: 'Whisper Woods', x: 1840, y: 470, key: 'mushroom', scale: 1.0, color: 0x4ade80, found: false },
            { name: 'Sun Dunes', x: 620, y: 1340, key: 'star', scale: 0.65, color: 0xf97316, found: false },
            { name: 'Iron Peaks', x: 1840, y: 1320, key: 'heart', scale: 0.48, color: 0xf43f5e, found: false }
        ];

        //  Scatter biome scenery & landmarks
        for (const lm of this.landmarks)
        {
            this.add.circle(lm.x, lm.y, 44, lm.color, 0.22).setStrokeStyle(3, lm.color);
            this.add.image(lm.x, lm.y, lm.key).setScale(lm.scale).setDepth(3);
            this.add.text(lm.x, lm.y + 58, lm.name, {
                fontFamily: 'Arial',
                fontSize: '15px',
                fontStyle: 'bold',
                color: '#ffffff',
                backgroundColor: '#0b141ecc',
                padding: { x: 8, y: 3 }
            }).setOrigin(0.5).setDepth(4);
        }

        //  Extra decorative trees/rocks scattered across the open world
        for (let i = 0; i < 26; i++)
        {
            const rx = Phaser.Math.Between(140, this.worldW - 140);
            const ry = Phaser.Math.Between(140, this.worldH - 140);
            this.add.image(rx, ry, 'mushroom').setScale(0.45).setAlpha(0.75);
        }

        this.sparkles = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'white' ],
            speed: { min: 40, max: 130 },
            scale: { start: 0.4, end: 0 },
            lifespan: 500,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(12);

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

        this.player = this.add.sprite(855, 675, 'player', 4).setScale(1.25).setDepth(10);
        this.cameras.main.setBounds(0, 0, this.worldW, this.worldH);
        this.cameras.main.startFollow(this.player, true, 0.1, 0.1);

        //  Edge compass indicators + live world minimap
        this.compassGfx = this.add.graphics().setScrollFactor(0).setDepth(18);
        this.miniX = 602;
        this.miniY = 404;
        this.miniW = 176;
        this.miniH = 132;

        this.add.rectangle(this.miniX + this.miniW / 2, this.miniY + this.miniH / 2, this.miniW, this.miniH, 0x0b161e, 0.88)
            .setStrokeStyle(2, 0x94a3b8).setScrollFactor(0).setDepth(18);
        this.add.text(this.miniX + 8, this.miniY + 6, 'OPEN WORLD MAP', {
            fontFamily: 'monospace',
            fontSize: '10px',
            color: '#94a3b8'
        }).setScrollFactor(0).setDepth(20);

        this.miniGfx = this.add.graphics().setScrollFactor(0).setDepth(19);
        this.trail = [ { x: 1180, y: 880 }, { x: 1020, y: 780 }, { x: 855, y: 675 } ];
        this.trailTimer = 0;

        //  Header & HUD
        this.add.text(400, 26, 'Open World', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#0a1612',
            strokeThickness: 5
        }).setOrigin(0.5).setScrollFactor(0).setDepth(20);

        this.hudText = this.add.text(400, 62, 'DISCOVERED: 1 / 5  |  GO ANYWHERE', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#ffd166',
            backgroundColor: '#0b161edd',
            padding: { x: 12, y: 4 }
        }).setOrigin(0.5).setScrollFactor(0).setDepth(20);

        this.add.text(400, 572, 'Arrows / WASD or Click anywhere to roam seamlessly across all biomes', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setScrollFactor(0).setDepth(20);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');
        this.manual = false;
        this.targetPoint = null;
        this.demoAngle = 2.45;

        this.input.on('pointerdown', (ptr) =>
        {
            this.manual = true;
            this.targetPoint = { x: ptr.worldX, y: ptr.worldY };
        });
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        let vx = 0;
        let vy = 0;

        if (this.cursors.left.isDown || this.wasd.A.isDown) vx = -1;
        else if (this.cursors.right.isDown || this.wasd.D.isDown) vx = 1;
        if (this.cursors.up.isDown || this.wasd.W.isDown) vy = -1;
        else if (this.cursors.down.isDown || this.wasd.S.isDown) vy = 1;

        if (vx !== 0 || vy !== 0)
        {
            this.manual = true;
            this.targetPoint = null;
            if (vx !== 0 && vy !== 0)
            {
                const inv = 1 / Math.SQRT2;
                vx *= inv;
                vy *= inv;
            }
        }
        else if (this.manual && this.targetPoint)
        {
            const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, this.targetPoint.x, this.targetPoint.y);
            if (d > 10)
            {
                const a = Phaser.Math.Angle.Between(this.player.x, this.player.y, this.targetPoint.x, this.targetPoint.y);
                vx = Math.cos(a);
                vy = Math.sin(a);
            }
            else
            {
                this.targetPoint = null;
            }
        }
        else if (!this.manual)
        {
            //  Auto-demo: sweeping open-world exploration across biomes
            this.demoAngle += dt * 0.42;
            const tx = 1200 + Math.cos(this.demoAngle) * 760;
            const ty = 900 + Math.sin(this.demoAngle * 1.2) * 520;
            const a = Phaser.Math.Angle.Between(this.player.x, this.player.y, tx, ty);
            vx = Math.cos(a);
            vy = Math.sin(a);
        }

        const speed = 290;
        this.player.x = Phaser.Math.Clamp(this.player.x + vx * speed * dt, 60, this.worldW - 60);
        this.player.y = Phaser.Math.Clamp(this.player.y + vy * speed * dt, 60, this.worldH - 60);

        if (vx < -0.1)
        {
            this.player.anims.play('dude-left', true);
        }
        else if (vx > 0.1)
        {
            this.player.anims.play('dude-right', true);
        }
        else
        {
            this.player.anims.play('dude-turn', true);
        }

        //  Discover landmarks in any order
        let foundCount = 0;
        for (const lm of this.landmarks)
        {
            if (!lm.found && Phaser.Math.Distance.Between(this.player.x, this.player.y, lm.x, lm.y) < 120)
            {
                lm.found = true;
                this.sparkles.explode(20, lm.x, lm.y);
            }
            if (lm.found) foundCount++;
        }
        this.hudText.setText(`DISCOVERED: ${foundCount} / ${this.landmarks.length}  |  POS (${Math.round(this.player.x)}, ${Math.round(this.player.y)})`);

        //  Record exploration trail
        this.trailTimer += delta;
        if (this.trailTimer > 160)
        {
            this.trailTimer = 0;
            this.trail.push({ x: this.player.x, y: this.player.y });
            if (this.trail.length > 60) this.trail.shift();
        }

        this.drawMinimapAndCompass();
    }

    drawMinimapAndCompass ()
    {
        const mg = this.miniGfx;
        mg.clear();
        const sx = this.miniW / this.worldW;
        const sy = this.miniH / this.worldH;

        //  Explored breadcrumb trail
        mg.lineStyle(2, 0xfbbf24, 0.55);
        mg.beginPath();
        for (let i = 0; i < this.trail.length; i++)
        {
            const px = this.miniX + this.trail[i].x * sx;
            const py = this.miniY + this.trail[i].y * sy;
            if (i === 0) mg.moveTo(px, py);
            else mg.lineTo(px, py);
        }
        mg.strokePath();

        //  Landmark pips on minimap + screen-edge compass pointers
        const cg = this.compassGfx;
        cg.clear();
        const cam = this.cameras.main;

        for (const lm of this.landmarks)
        {
            mg.fillStyle(lm.found ? lm.color : 0x64748b, 1);
            mg.fillCircle(this.miniX + lm.x * sx, this.miniY + lm.y * sy, lm.found ? 4 : 3);

            const scrX = lm.x - cam.scrollX;
            const scrY = lm.y - cam.scrollY;
            if (scrX < 30 || scrX > 770 || scrY < 60 || scrY > 540)
            {
                const a = Phaser.Math.Angle.Between(400, 300, scrX, scrY);
                const ex = Phaser.Math.Clamp(400 + Math.cos(a) * 355, 34, 766);
                const ey = Phaser.Math.Clamp(300 + Math.sin(a) * 235, 68, 535);
                cg.fillStyle(lm.color, 0.9);
                cg.fillCircle(ex, ey, 6);
            }
        }

        //  Camera viewport box & player dot on minimap
        mg.lineStyle(1.5, 0xffffff, 0.55);
        mg.strokeRect(this.miniX + cam.scrollX * sx, this.miniY + cam.scrollY * sy, 800 * sx, 600 * sy);
        mg.fillStyle(0xffffff, 1);
        mg.fillCircle(this.miniX + this.player.x * sx, this.miniY + this.player.y * sy, 4);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1f3b28',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
