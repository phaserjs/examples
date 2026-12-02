class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky2.png');
        this.load.spritesheet('hero', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('star', 'assets/sprites/star.png');
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Title
        this.add.text(400, 26, 'Win Conditions', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'green', 'white' ],
            speed: { min: 60, max: 170 },
            lifespan: 450,
            scale: { start: 0.3, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(30);

        if (!this.anims.exists('dude-left'))
        {
            this.anims.create({
                key: 'dude-left',
                frames: this.anims.generateFrameNumbers('hero', { start: 0, end: 3 }),
                frameRate: 10,
                repeat: -1
            });
            this.anims.create({
                key: 'dude-turn',
                frames: [ { key: 'hero', frame: 4 } ],
                frameRate: 20
            });
            this.anims.create({
                key: 'dude-right',
                frames: this.anims.generateFrameNumbers('hero', { start: 5, end: 8 }),
                frameRate: 10,
                repeat: -1
            });
        }

        //  Create 4 interactive mini-arenas in a 2x2 grid
        this.makeCard(204, 174, '1. LAST ONE STANDING', 0xf87171, () => this.knockOutNext());
        this.makeCard(596, 174, '2. REACH THE GOAL', 0x4ade80, () =>
        {
            this.goalRunner.x = Math.min(726, this.goalRunner.x + 56);
        });
        this.makeCard(204, 412, '3. CAPTURE THE FLAG', 0x38bdf8, () =>
        {
            this.ctfSpeedBoost = 0.6;
        });
        this.makeCard(596, 412, '4. MOST POINTS', 0xfde047, () => this.scorePointP1());

        this.setupLastStanding();
        this.setupReachGoal();
        this.setupCaptureFlag();
        this.setupMostPoints();

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'Click Any Quadrant to Advance That Win Condition  |  4 Classic Ways a Match Ends', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    makeCard (cx, cy, title, accent, onClick)
    {
        const bg = this.add.rectangle(cx, cy, 372, 222, 0x0b1120, 0.9)
            .setStrokeStyle(2, accent)
            .setInteractive({ useHandCursor: true });
        this.add.rectangle(cx, cy - 94, 372, 34, 0x1e293b, 0.95);
        this.add.text(cx - 170, cy - 94, title, {
            font: 'bold 14px Arial',
            fill: Phaser.Display.Color.IntegerToColor(accent).rgba
        }).setOrigin(0, 0.5);
        this.add.text(cx + 170, cy - 94, 'CLICK', {
            font: 'bold 11px Arial',
            fill: '#94a3b8'
        }).setOrigin(1, 0.5);

        //  Mini ground strip
        this.add.rectangle(cx, cy + 88, 348, 8, 0x334155);
        bg.on('pointerdown', onClick);
    }

    setupLastStanding ()
    {
        this.fighters = [];
        const colors = [ 0xfde047, 0x38bdf8, 0x4ade80, 0xf87171 ];
        for (let i = 0; i < 4; i++)
        {
            const f = this.add.sprite(88 + i * 76, 232, 'hero', 4).setScale(1.0).setTint(colors[i]);
            f.setData('alive', true);
            this.fighters.push(f);
        }
        //  Eliminate 2 fighters initially so the showdown is unmistakable right away
        this.fighters[3].setAlpha(0.22).setAngle(90).setY(246).setData('alive', false);
        this.fighters[2].setAlpha(0.22).setAngle(90).setY(246).setData('alive', false);

        this.lsStatus = this.add.text(204, 134, '2 / 4 REMAINING', { font: 'bold 15px Arial', fill: '#fca5a5' }).setOrigin(0.5);
        this.lsTimer = 0;
    }

    knockOutNext ()
    {
        const alive = this.fighters.filter((f) => f.getData('alive'));
        if (alive.length <= 1)
        {
            for (let i = 0; i < this.fighters.length; i++)
            {
                this.fighters[i].setAlpha(1).setAngle(0).setY(232).setData('alive', true);
                this.fighters[i].anims.play('dude-turn');
            }
            this.lsStatus.setText('4 / 4 REMAINING').setColor('#fca5a5');
            return;
        }
        const victim = alive[alive.length - 1];
        victim.setData('alive', false);
        victim.anims.play('dude-turn');
        this.sparks.explode(12, victim.x, victim.y);
        this.tweens.add({ targets: victim, alpha: 0.22, angle: 90, y: 246, duration: 280 });

        const left = alive.length - 1;
        this.lsStatus.setText(left === 1 ? '★ LAST SURVIVOR WINS! ★' : `${left} / 4 REMAINING`)
            .setColor(left === 1 ? '#fde047' : '#fca5a5');
    }

    setupReachGoal ()
    {
        //  Green checkered goal archway on right
        this.add.rectangle(730, 212, 6, 94, 0x4ade80);
        const g = this.add.graphics();
        g.fillStyle(0x4ade80, 1);
        g.fillTriangle(733, 165, 764, 178, 733, 191);

        this.goalRunner = this.add.sprite(565, 232, 'hero', 4).setScale(1.0).setTint(0x86efac);
        this.goalRunner.anims.play('dude-right', true);
        this.goalStatus = this.add.text(596, 134, 'SPRINT TO THE GOAL FLAG', { font: 'bold 15px Arial', fill: '#86efac' }).setOrigin(0.5);
        this.goalPause = 0;
    }

    setupCaptureFlag ()
    {
        //  Blue Home Base (left) & Red Enemy Base (right)
        this.add.rectangle(74, 466, 62, 64, 0x1d4ed8, 0.35).setStrokeStyle(2, 0x38bdf8);
        this.add.text(74, 424, 'HOME', { font: 'bold 11px Arial', fill: '#38bdf8' }).setOrigin(0.5);
        this.add.rectangle(334, 466, 62, 64, 0x991b1b, 0.35).setStrokeStyle(2, 0xf87171);
        this.add.text(334, 424, 'ENEMY', { font: 'bold 11px Arial', fill: '#f87171' }).setOrigin(0.5);

        this.ctfRunner = this.add.sprite(265, 470, 'hero', 4).setScale(1.0).setTint(0x38bdf8);
        this.ctfRunner.anims.play('dude-left', true);
        this.flagContainer = this.add.container(334, 462);
        const pole = this.add.rectangle(0, 0, 4, 42, 0xe2e8f0);
        const cloth = this.add.triangle(12, -10, 0, -10, 22, 0, 0, 10, 0xef4444);
        this.flagContainer.add([ pole, cloth ]);

        this.ctfHasFlag = true;
        this.ctfSpeedBoost = 0;
        this.ctfStatus = this.add.text(204, 372, 'CARRYING FLAG HOME!', { font: 'bold 15px Arial', fill: '#38bdf8' }).setOrigin(0.5);
    }

    setupMostPoints ()
    {
        this.p1Score = 300;
        this.p2Score = 200;
        this.mpTimer = 4.2;

        this.mpP1 = this.add.sprite(505, 470, 'hero', 4).setScale(0.95).setTint(0x38bdf8);
        this.mpP2 = this.add.sprite(688, 470, 'hero', 4).setScale(0.95).setTint(0xfde047);
        this.mpGem = this.add.image(596, 468, 'star').setScale(0.36);

        this.mpScoreTxt = this.add.text(596, 372, 'P1: 300   vs   P2: 200', { font: 'bold 15px Arial', fill: '#fde047' }).setOrigin(0.5);
        this.add.rectangle(596, 404, 240, 10, 0x1e293b);
        this.mpBar = this.add.rectangle(476, 404, 170, 10, 0xfde047).setOrigin(0, 0.5);
    }

    scorePointP1 ()
    {
        this.p1Score += 100;
        this.sparks.explode(10, this.mpP1.x, this.mpP1.y - 10);
        this.mpScoreTxt.setText(`P1: ${this.p1Score}   vs   P2: ${this.p2Score}`);
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        //  1. Last One Standing auto-step
        this.lsTimer += dt;
        if (this.lsTimer > 1.35)
        {
            this.lsTimer = 0;
            this.knockOutNext();
        }

        //  2. Reach the Goal runner
        if (this.goalPause > 0)
        {
            this.goalRunner.y = 232;
            this.goalRunner.anims.play('dude-turn');
            this.goalPause -= dt;
            if (this.goalPause <= 0)
            {
                this.goalRunner.x = 450;
                this.goalStatus.setText('SPRINT TO THE GOAL FLAG').setColor('#86efac');
            }
        }
        else
        {
            this.goalRunner.x += 108 * dt;
            this.goalRunner.y = 232 - Math.abs(Math.sin(time * 0.012)) * 8;
            this.goalRunner.anims.play('dude-right', true);
            if (this.goalRunner.x >= 724)
            {
                this.goalStatus.setText('★ GOAL REACHED! WIN! ★').setColor('#fde047');
                this.sparks.explode(14, 730, 212);
                this.goalPause = 1.0;
            }
        }

        //  3. Capture the Flag loop
        const ctfSpd = (this.ctfSpeedBoost > 0 ? 220 : 115);
        this.ctfSpeedBoost = Math.max(0, this.ctfSpeedBoost - dt);
        if (!this.ctfHasFlag)
        {
            this.ctfRunner.x += ctfSpd * dt;
            this.ctfRunner.anims.play('dude-right', true);
            this.flagContainer.setPosition(334, 462);
            if (this.ctfRunner.x >= 324)
            {
                this.ctfHasFlag = true;
                this.ctfStatus.setText('FLAG GRABBED — RETURN HOME!').setColor('#fde047');
            }
        }
        else
        {
            this.ctfRunner.x -= ctfSpd * dt;
            this.ctfRunner.anims.play('dude-left', true);
            this.flagContainer.setPosition(this.ctfRunner.x + 14, this.ctfRunner.y - 12);
            if (this.ctfRunner.x <= 82)
            {
                this.ctfHasFlag = false;
                this.sparks.explode(14, 74, 466);
                this.ctfStatus.setText('★ FLAG CAPTURED! SCORE! ★').setColor('#4ade80');
            }
        }

        //  4. Most Points timer & gem race
        this.mpTimer -= dt;
        this.mpGem.angle += 90 * dt;
        const dir1 = Math.sign(this.mpGem.x - this.mpP1.x);
        const dir2 = Math.sign(this.mpGem.x - this.mpP2.x);
        this.mpP1.x += dir1 * 78 * dt;
        this.mpP2.x += dir2 * 62 * dt;
        this.mpP1.anims.play(dir1 < 0 ? 'dude-left' : (dir1 > 0 ? 'dude-right' : 'dude-turn'), true);
        this.mpP2.anims.play(dir2 < 0 ? 'dude-left' : (dir2 > 0 ? 'dude-right' : 'dude-turn'), true);

        if (Math.abs(this.mpP1.x - this.mpGem.x) < 20)
        {
            this.p1Score += 100;
            this.sparks.explode(8, this.mpGem.x, this.mpGem.y);
            this.mpGem.x = Phaser.Math.Between(460, 730);
        }
        else if (Math.abs(this.mpP2.x - this.mpGem.x) < 20)
        {
            this.p2Score += 100;
            this.sparks.explode(8, this.mpGem.x, this.mpGem.y);
            this.mpGem.x = Phaser.Math.Between(460, 730);
        }

        if (this.mpTimer <= 0)
        {
            const winner = this.p1Score >= this.p2Score ? 'P1 WINS!' : 'P2 WINS!';
            this.mpScoreTxt.setText(`TIME UP — ${winner} (${this.p1Score}-${this.p2Score})`);
            this.mpTimer = 6.0;
            this.p1Score = 100;
            this.p2Score = 100;
        }
        else
        {
            this.mpScoreTxt.setText(`P1: ${this.p1Score}   vs   P2: ${this.p2Score}`);
        }
        this.mpBar.width = Math.max(4, 240 * (this.mpTimer / 6.0));
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b1120',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
