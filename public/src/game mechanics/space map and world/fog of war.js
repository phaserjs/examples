class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('grass', 'assets/skies/grass.jpg');
        this.load.spritesheet('player', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.image('slime', 'assets/sprites/slime.png');
        this.load.image('mushroom', 'assets/sprites/mushroom2.png');
        this.load.image('crate', 'assets/sprites/crate32.png');
    }

    create ()
    {
        //  Underlying terrain & map features
        this.add.image(400, 300, 'grass').setDisplaySize(800, 600).setTint(0x52824c);

        const terrain = this.add.graphics();
        terrain.lineStyle(32, 0x2563eb, 0.72);
        terrain.beginPath();
        terrain.moveTo(460, 40);
        terrain.lineTo(410, 240);
        terrain.lineTo(520, 420);
        terrain.lineTo(475, 580);
        terrain.strokePath();

        //  Resources & scenery visible once explored
        for (const [ x, y ] of [ [ 155, 190 ], [ 210, 405 ], [ 360, 155 ], [ 625, 220 ], [ 675, 430 ] ])
        {
            this.add.image(x, y, 'mushroom').setScale(0.65);
        }
        for (const [ x, y ] of [ [ 265, 230 ], [ 565, 165 ], [ 610, 380 ] ])
        {
            this.add.image(x, y, 'diamond').setScale(1.3);
        }
        this.add.image(135, 320, 'crate').setScale(1.3);
        this.add.image(690, 295, 'star').setScale(0.5);

        //  Hidden enemies ONLY revealed inside active vision radius (not memory shroud)
        this.enemies = [
            this.add.image(380, 285, 'slime').setScale(1.05).setDepth(3),
            this.add.image(555, 295, 'slime').setScale(1.05).setDepth(3),
            this.add.image(640, 190, 'slime').setScale(1.05).setDepth(3)
        ];

        //  Generate soft circular vision brush texture for RenderTexture erasing
        this.visionRadius = 115;
        const b = this.make.graphics({ add: false });
        for (let r = this.visionRadius; r > 0; r -= 8)
        {
            const a = r > this.visionRadius - 26 ? 0.25 : 1;
            b.fillStyle(0xffffff, a);
            b.fillCircle(this.visionRadius, this.visionRadius, r);
        }
        b.generateTexture('vision-brush', this.visionRadius * 2, this.visionRadius * 2);
        b.destroy();

        //  Two-layer Phaser 4 RenderTexture Fog of War:
        //  1) shroudRT (memory dim fog)  2) fogRT (pitch-black unexplored areas)
        this.shroudRT = this.add.renderTexture(0, 0, 800, 600).setOrigin(0, 0).setDepth(5);
        this.fogRT = this.add.renderTexture(0, 0, 800, 600).setOrigin(0, 0).setDepth(6);
        this.visionRing = this.add.circle(0, 0, this.visionRadius - 10, 0x4ade80, 0.04)
            .setStrokeStyle(2, 0x4ade80, 0.85).setDepth(8);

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

        this.player = this.add.sprite(320, 295, 'player', 4).setScale(1.15).setDepth(9);

        //  Header, Reset button & Footer
        this.add.text(400, 26, 'Fog of War', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#060a12',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.hudText = this.add.text(400, 62, '', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#4ade80',
            backgroundColor: '#070b14dd',
            padding: { x: 12, y: 4 }
        }).setOrigin(0.5).setDepth(20);

        const resetBtn = this.add.text(772, 26, 'Reset Fog', {
            fontFamily: 'Arial',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: '#334155',
            padding: { x: 10, y: 5 }
        }).setOrigin(1, 0.5).setDepth(20).setInteractive({ useHandCursor: true });

        resetBtn.on('pointerdown', () => this.resetFog(false));

        this.add.text(400, 572, 'Move scout with Arrows / WASD or Click to scout  |  Black: Unseen  •  Dim: Explored  •  Clear: Live Vision', {
            fontFamily: 'Arial',
            fontSize: '13px',
            color: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');
        this.manual = false;
        this.target = null;
        this.demoT = 0.28;

        this.input.on('pointerdown', (ptr) =>
        {
            if (ptr.y < 52) return;
            this.manual = true;
            this.target = { x: ptr.x, y: ptr.y };
        });

        this.resetFog(true);
    }

    resetFog (seedTrail)
    {
        this.fogRT.clear().fill(0x060a14, 0.96);

        if (seedTrail)
        {
            //  Pre-scout an initial path from the left so all 3 fog states show immediately
            for (let s = 0; s <= 0.28; s += 0.02)
            {
                const sx = 95 + s * 610;
                const sy = 300 + Math.sin(s * 9) * 95;
                this.fogRT.erase('vision-brush', sx, sy);
            }
            this.player.setPosition(95 + 0.28 * 610, 300 + Math.sin(0.28 * 9) * 95);
        }
        else
        {
            this.fogRT.erase('vision-brush', this.player.x, this.player.y);
        }
        this.fogRT.render();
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
            this.target = null;
            if (vx !== 0 && vy !== 0)
            {
                const inv = 1 / Math.SQRT2;
                vx *= inv;
                vy *= inv;
            }
        }
        else if (this.manual && this.target)
        {
            if (Phaser.Math.Distance.Between(this.player.x, this.player.y, this.target.x, this.target.y) > 8)
            {
                const a = Phaser.Math.Angle.Between(this.player.x, this.player.y, this.target.x, this.target.y);
                vx = Math.cos(a);
                vy = Math.sin(a);
            }
            else
            {
                this.target = null;
            }
        }
        else if (!this.manual)
        {
            this.demoT += dt * 0.14;
            if (this.demoT > 1)
            {
                this.demoT = 0;
                this.fogRT.clear().fill(0x060a14, 0.96).render();
            }
            const tx = 95 + this.demoT * 610;
            const ty = 300 + Math.sin(this.demoT * 9) * 95;
            this.player.setPosition(tx, ty);
            this.player.anims.play('dude-right', true);
        }

        if (vx !== 0 || vy !== 0)
        {
            this.player.x = Phaser.Math.Clamp(this.player.x + vx * 210 * dt, 40, 760);
            this.player.y = Phaser.Math.Clamp(this.player.y + vy * 210 * dt, 70, 535);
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
        }
        else if (this.manual)
        {
            this.player.anims.play('dude-turn', true);
        }

        //  Erase permanent unexplored fog & update dynamic active vision shroud
        this.fogRT.erase('vision-brush', this.player.x, this.player.y).render();
        this.shroudRT.clear().fill(0x09111f, 0.56).erase('vision-brush', this.player.x, this.player.y).render();
        this.visionRing.setPosition(this.player.x, this.player.y);

        //  Reveal enemies only when inside live sightline
        let spotted = 0;
        for (const e of this.enemies)
        {
            const vis = Phaser.Math.Distance.Between(this.player.x, this.player.y, e.x, e.y) < this.visionRadius - 8;
            e.setVisible(vis);
            if (vis) spotted++;
        }

        this.hudText.setText(spotted > 0
            ? `VISION ACTIVE  |  ENEMY SPOTTED: ${spotted}`
            : 'SCOUTING UNKNOWN TERRITORY...');
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#060a14',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
