class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sunset', 'assets/skies/sunset.png');
        this.load.image('orb1', 'assets/sprites/orb-red.png');
        this.load.image('orb2', 'assets/sprites/orb-blue.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'sunset');
        this.add.rectangle(400, 496, 800, 208, 0x1e293b, 0.92);
        this.add.rectangle(400, 394, 800, 6, 0x64748b);

        //  Title
        this.add.text(400, 24, 'Versus / PvP', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Classic Fighting Game Health Bars & VS Emblem
        this.add.rectangle(200, 84, 306, 26, 0x0f172a, 0.92).setStrokeStyle(2, 0xfbbf24);
        this.p1Bar = this.add.rectangle(350, 84, 300, 20, 0xfbbf24).setOrigin(1, 0.5);
        this.add.text(48, 52, 'P1 WARRIOR', { font: 'bold 14px Arial', fill: '#fde047', stroke: '#000', strokeThickness: 3 });

        this.add.rectangle(600, 84, 306, 26, 0x0f172a, 0.92).setStrokeStyle(2, 0x38bdf8);
        this.p2Bar = this.add.rectangle(450, 84, 300, 20, 0x38bdf8).setOrigin(0, 0.5);
        this.add.text(752, 52, 'P2 SWASHBUCKLER', { font: 'bold 14px Arial', fill: '#38bdf8', stroke: '#000', strokeThickness: 3 }).setOrigin(1, 0);

        this.add.circle(400, 82, 32, 0x0f172a, 0.96).setStrokeStyle(3, 0xf8fafc);
        this.add.text(400, 82, 'VS', { font: 'bold 24px Arial', fill: '#ffffff' }).setOrigin(0.5);
        this.scoreTxt = this.add.text(400, 126, 'WINS  1  —  0', {
            font: 'bold 14px Arial',
            fill: '#e2e8f0',
            backgroundColor: '#0f172a',
            padding: { x: 10, y: 3 }
        }).setOrigin(0.5);

        //  Fighters & Shadows
        this.p1Shadow = this.add.ellipse(230, 412, 92, 22, 0x000000, 0.45);
        this.p2Shadow = this.add.ellipse(570, 412, 92, 22, 0x000000, 0.45);

        this.p1 = this.add.image(230, 344, 'monsters', 'hero-warrior').setScale(0.92);
        this.p2 = this.add.image(570, 344, 'monsters', 'swashbuckler').setScale(0.98).setFlipX(true);

        this.p1Tag = this.add.text(230, 258, 'P1', { font: 'bold 14px Arial', fill: '#fde047', backgroundColor: '#0f172a', padding: { x: 6, y: 2 } }).setOrigin(0.5);
        this.p2Tag = this.add.text(570, 258, 'P2', { font: 'bold 14px Arial', fill: '#38bdf8', backgroundColor: '#0f172a', padding: { x: 6, y: 2 } }).setOrigin(0.5);

        this.koBanner = this.add.text(400, 214, '', {
            font: 'bold 34px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 6
        }).setOrigin(0.5);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'blue', 'white' ],
            speed: { min: 70, max: 210 },
            lifespan: 340,
            scale: { start: 0.36, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Interactive quick-strike buttons for mouse users too
        const makeBtn = (x, label, color, cb) =>
        {
            const b = this.add.rectangle(x, 488, 178, 36, color, 0.92)
                .setStrokeStyle(2, 0xffffff)
                .setInteractive({ useHandCursor: true });
            this.add.text(x, 488, label, { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
            b.on('pointerdown', cb);
        };
        makeBtn(220, 'P1 FIREBALL (F)', 0xd97706, () =>
        {
            this.p1Manual = true;
            this.fireAttack(1);
        });
        makeBtn(580, 'P2 FIREBALL (K)', 0x0284c7, () =>
        {
            this.p2Manual = true;
            this.fireAttack(2);
        });

        this.p1Hp = 78;
        this.p2Hp = 64;
        this.p1Wins = 1;
        this.p2Wins = 0;
        this.p1Manual = false;
        this.p2Manual = false;
        this.cd1 = 0;
        this.cd2 = 0;
        this.roundResetting = false;
        this.projectiles = [];

        this.updateBars();
        //  Launch initial clash projectiles so PvP exchange is immediately visible
        this.fireAttack(1, 325);
        this.fireAttack(2, 495);

        this.keys = this.input.keyboard.addKeys('A,D,F,K,SPACE,ENTER');
        this.cursors = this.input.keyboard.createCursorKeys();

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'P1: A / D Move, F Attack  |  P2: Left / Right Move, K Attack  |  Or Click Attack Buttons', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    fireAttack (who, startX)
    {
        if (this.roundResetting)
        {
            return;
        }
        const fighter = who === 1 ? this.p1 : this.p2;
        const dir = who === 1 ? 1 : -1;
        const px = startX !== undefined ? startX : fighter.x + dir * 48;
        const py = fighter.y - 6;
        const orb = this.add.image(px, py, who === 1 ? 'orb1' : 'orb2')
            .setScale(1.45)
            .setTint(who === 1 ? 0xfbbf24 : 0x38bdf8);
        orb.owner = who;
        orb.vx = dir * 390;
        this.projectiles.push(orb);

        //  Attack lunge animation
        this.tweens.add({ targets: fighter, x: fighter.x + dir * 16, duration: 90, yoyo: true });
    }

    updateBars ()
    {
        this.p1Bar.width = Math.max(0, 300 * (this.p1Hp / 100));
        this.p2Bar.width = Math.max(0, 300 * (this.p2Hp / 100));
    }

    hitFighter (targetNum, x, y)
    {
        const dmg = Phaser.Math.Between(12, 16);
        const target = targetNum === 1 ? this.p1 : this.p2;
        if (targetNum === 1) this.p1Hp = Math.max(0, this.p1Hp - dmg);
        else this.p2Hp = Math.max(0, this.p2Hp - dmg);
        this.updateBars();

        this.sparks.explode(14, x, y);
        target.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
        this.time.delayedCall(90, () => target.clearTint());

        const pop = this.add.text(x, y - 40, `-${dmg}`, {
            font: 'bold 20px Arial',
            fill: targetNum === 1 ? '#fde047' : '#38bdf8',
            stroke: '#000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: y - 82, alpha: 0, duration: 550, onComplete: () => pop.destroy() });

        if ((this.p1Hp <= 0 || this.p2Hp <= 0) && !this.roundResetting)
        {
            this.roundResetting = true;
            const p1Won = this.p2Hp <= 0;
            if (p1Won) this.p1Wins++;
            else this.p2Wins++;
            this.scoreTxt.setText(`WINS  ${this.p1Wins}  —  ${this.p2Wins}`);
            this.koBanner.setText(p1Won ? 'K.O.!  P1 WINS!' : 'K.O.!  P2 WINS!').setColor(p1Won ? '#fde047' : '#38bdf8');
            this.time.delayedCall(1200, () =>
            {
                this.p1Hp = 100;
                this.p2Hp = 100;
                this.koBanner.setText('');
                this.roundResetting = false;
                this.updateBars();
            });
        }
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const t = time / 1000;

        if (this.keys.A.isDown || this.keys.D.isDown || this.keys.F.isDown || this.keys.SPACE.isDown) this.p1Manual = true;
        if (this.cursors.left.isDown || this.cursors.right.isDown || this.keys.K.isDown || this.keys.ENTER.isDown) this.p2Manual = true;

        if (this.p1Manual)
        {
            if (this.keys.A.isDown) this.p1.x -= 240 * dt;
            if (this.keys.D.isDown) this.p1.x += 240 * dt;
        }
        else
        {
            this.p1.x = 220 + Math.sin(t * 2.4) * 55;
        }

        if (this.p2Manual)
        {
            if (this.cursors.left.isDown) this.p2.x -= 240 * dt;
            if (this.cursors.right.isDown) this.p2.x += 240 * dt;
        }
        else
        {
            this.p2.x = 580 - Math.sin(t * 2.1 + 0.6) * 55;
        }

        this.p1.x = Phaser.Math.Clamp(this.p1.x, 86, this.p2.x - 120);
        this.p2.x = Phaser.Math.Clamp(this.p2.x, this.p1.x + 120, 714);
        this.p1Shadow.x = this.p1.x;
        this.p2Shadow.x = this.p2.x;
        this.p1Tag.setPosition(this.p1.x, 258);
        this.p2Tag.setPosition(this.p2.x, 258);

        this.cd1 += delta;
        this.cd2 += delta;
        if (this.cd1 > 900 && (!this.p1Manual || this.keys.F.isDown || this.keys.SPACE.isDown))
        {
            this.cd1 = 0;
            this.fireAttack(1);
        }
        if (this.cd2 > 1050 && (!this.p2Manual || this.keys.K.isDown || this.keys.ENTER.isDown))
        {
            this.cd2 = 0;
            this.fireAttack(2);
        }

        for (let i = this.projectiles.length - 1; i >= 0; i--)
        {
            const p = this.projectiles[i];
            p.x += p.vx * dt;
            const enemy = p.owner === 1 ? this.p2 : this.p1;

            if (Math.abs(p.x - enemy.x) < 42)
            {
                this.hitFighter(p.owner === 1 ? 2 : 1, p.x, p.y);
                p.destroy();
                this.projectiles.splice(i, 1);
            }
            else if (p.x < 0 || p.x > 800)
            {
                p.destroy();
                this.projectiles.splice(i, 1);
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1e1b4b',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
