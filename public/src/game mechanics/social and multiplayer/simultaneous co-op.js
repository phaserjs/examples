class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('space', 'assets/skies/deep-space.jpg');
        this.load.image('ship1', 'assets/sprites/x2kship.png');
        this.load.image('ship2', 'assets/sprites/xenon2_ship.png');
        this.load.image('orb1', 'assets/sprites/orb-red.png');
        this.load.image('orb2', 'assets/sprites/orb-blue.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.bg = this.add.tileSprite(400, 300, 800, 600, 'space');

        //  Title
        this.add.text(400, 26, 'Simultaneous Co-op', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Top HUD: 1UP, Shared Boss HP, 2UP
        this.add.rectangle(108, 72, 168, 46, 0x0f172a, 0.88).setStrokeStyle(2, 0xfbbf24);
        this.p1ScoreTxt = this.add.text(108, 72, '1UP  0420', { font: 'bold 16px Arial', fill: '#fbbf24' }).setOrigin(0.5);

        this.add.rectangle(692, 72, 168, 46, 0x0f172a, 0.88).setStrokeStyle(2, 0x38bdf8);
        this.p2ScoreTxt = this.add.text(692, 72, '2UP  0390', { font: 'bold 16px Arial', fill: '#38bdf8' }).setOrigin(0.5);

        this.add.text(400, 56, 'SHARED RAID BOSS', { font: 'bold 13px Arial', fill: '#f87171' }).setOrigin(0.5);
        this.add.rectangle(400, 78, 320, 18, 0x1e293b).setStrokeStyle(2, 0x475569);
        this.bossBar = this.add.rectangle(242, 78, 316, 14, 0xef4444).setOrigin(0, 0.5);

        this.comboBanner = this.add.text(400, 108, 'CO-OP CROSSFIRE x2!', {
            font: 'bold 16px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Shared Boss
        this.bossMaxHp = 100;
        this.bossHp = 72;
        this.boss = this.add.image(400, 232, 'monsters', 'magmagolem').setScale(0.74);
        this.bossHits = { p1: 0, p2: 0 };

        //  Co-op Players on the same screen
        this.p1 = this.add.image(210, 462, 'ship1').setScale(1.06).setTint(0xfde047);
        this.p1Tag = this.add.text(210, 502, '1UP', { font: 'bold 14px Arial', fill: '#fde047', backgroundColor: '#0f172a', padding: { x: 6, y: 2 } }).setOrigin(0.5);

        this.p2 = this.add.image(590, 462, 'ship2').setScale(1.4).setTint(0x38bdf8);
        this.p2Tag = this.add.text(590, 502, '2UP', { font: 'bold 14px Arial', fill: '#38bdf8', backgroundColor: '#0f172a', padding: { x: 6, y: 2 } }).setOrigin(0.5);

        this.p1Score = 420;
        this.p2Score = 390;
        this.p1Manual = false;
        this.p2Manual = false;
        this.fireTimer1 = 0;
        this.fireTimer2 = 0;
        this.shots = [];

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'blue' ],
            speed: { min: 60, max: 180 },
            lifespan: 360,
            scale: { start: 0.35, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Pre-seed converging shots so co-op fire is immediately visible
        this.spawnShot(1, 240, 405);
        this.spawnShot(1, 315, 315);
        this.spawnShot(2, 560, 405);
        this.spawnShot(2, 485, 315);

        //  Controls: P1 = WASD + Space, P2 = Arrows + Enter
        this.wasd = this.input.keyboard.addKeys('W,A,S,D,SPACE');
        this.cursors = this.input.keyboard.createCursorKeys();
        this.enterKey = this.input.keyboard.addKey('ENTER');

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'P1: WASD + SPACE  |  P2: Arrows + ENTER  |  Both Players Share One Screen vs the Boss', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    spawnShot (playerNum, sx, sy)
    {
        const key = playerNum === 1 ? 'orb1' : 'orb2';
        const tint = playerNum === 1 ? 0xfbbf24 : 0x38bdf8;
        const shot = this.add.image(sx, sy, key).setScale(0.95).setTint(tint);
        const angle = Phaser.Math.Angle.Between(sx, sy, this.boss.x, this.boss.y);
        shot.vx = Math.cos(angle) * 420;
        shot.vy = Math.sin(angle) * 420;
        shot.owner = playerNum;
        this.shots.push(shot);
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const t = time / 1000;
        this.bg.tilePositionY -= 38 * dt;

        //  Boss hovers across top arena
        this.boss.x = 400 + Math.sin(t * 1.1) * 140;
        this.boss.y = 232 + Math.cos(t * 2.2) * 14;

        //  P1 controls or auto-pilot
        if (this.wasd.A.isDown || this.wasd.D.isDown || this.wasd.W.isDown || this.wasd.S.isDown || this.wasd.SPACE.isDown)
        {
            this.p1Manual = true;
        }
        if (this.p1Manual)
        {
            if (this.wasd.A.isDown) this.p1.x -= 260 * dt;
            if (this.wasd.D.isDown) this.p1.x += 260 * dt;
            if (this.wasd.W.isDown) this.p1.y -= 220 * dt;
            if (this.wasd.S.isDown) this.p1.y += 220 * dt;
        }
        else
        {
            this.p1.x = 205 + Math.sin(t * 1.8) * 95;
            this.p1.y = 458 + Math.cos(t * 2.1) * 24;
        }
        this.p1.x = Phaser.Math.Clamp(this.p1.x, 56, 744);
        this.p1.y = Phaser.Math.Clamp(this.p1.y, 320, 490);
        this.p1Tag.setPosition(this.p1.x, this.p1.y + 40);

        //  P2 controls or auto-pilot
        if (this.cursors.left.isDown || this.cursors.right.isDown || this.cursors.up.isDown || this.cursors.down.isDown || this.enterKey.isDown)
        {
            this.p2Manual = true;
        }
        if (this.p2Manual)
        {
            if (this.cursors.left.isDown) this.p2.x -= 260 * dt;
            if (this.cursors.right.isDown) this.p2.x += 260 * dt;
            if (this.cursors.up.isDown) this.p2.y -= 220 * dt;
            if (this.cursors.down.isDown) this.p2.y += 220 * dt;
        }
        else
        {
            this.p2.x = 595 + Math.cos(t * 1.8) * 95;
            this.p2.y = 458 + Math.sin(t * 2.1) * 24;
        }
        this.p2.x = Phaser.Math.Clamp(this.p2.x, 56, 744);
        this.p2.y = Phaser.Math.Clamp(this.p2.y, 320, 490);
        this.p2Tag.setPosition(this.p2.x, this.p2.y + 40);

        //  Converging co-op firing
        this.fireTimer1 += delta;
        this.fireTimer2 += delta;
        if ((!this.p1Manual || this.wasd.SPACE.isDown) && this.fireTimer1 > 290)
        {
            this.fireTimer1 = 0;
            this.spawnShot(1, this.p1.x, this.p1.y - 26);
        }
        if ((!this.p2Manual || this.enterKey.isDown) && this.fireTimer2 > 310)
        {
            this.fireTimer2 = 0;
            this.spawnShot(2, this.p2.x, this.p2.y - 26);
        }

        //  Update shots and check boss hits
        for (let i = this.shots.length - 1; i >= 0; i--)
        {
            const s = this.shots[i];
            s.x += s.vx * dt;
            s.y += s.vy * dt;

            if (Phaser.Math.Distance.Between(s.x, s.y, this.boss.x, this.boss.y) < 62)
            {
                const crossfire = (time - this.bossHits.p1 < 650) && (time - this.bossHits.p2 < 650);
                const dmg = crossfire ? 4 : 2;
                const pts = crossfire ? 20 : 10;

                if (s.owner === 1)
                {
                    this.bossHits.p1 = time;
                    this.p1Score += pts;
                    this.p1ScoreTxt.setText(`1UP  ${String(this.p1Score).padStart(4, '0')}`);
                }
                else
                {
                    this.bossHits.p2 = time;
                    this.p2Score += pts;
                    this.p2ScoreTxt.setText(`2UP  ${String(this.p2Score).padStart(4, '0')}`);
                }

                this.bossHp -= dmg;
                this.sparks.explode(crossfire ? 10 : 5, s.x, s.y);
                this.boss.setTint(0xffcc66);
                this.time.delayedCall(65, () => this.boss.clearTint());

                if (this.bossHp <= 0)
                {
                    this.sparks.explode(36, this.boss.x, this.boss.y);
                    this.bossHp = this.bossMaxHp;
                }
                this.bossBar.width = 316 * (this.bossHp / this.bossMaxHp);

                s.destroy();
                this.shots.splice(i, 1);
            }
            else if (s.y < 100 || s.x < 0 || s.x > 800)
            {
                s.destroy();
                this.shots.splice(i, 1);
            }
        }

        const activeCombo = (time - this.bossHits.p1 < 750) && (time - this.bossHits.p2 < 750);
        this.comboBanner.setAlpha(activeCombo ? 1 : 0.35);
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
