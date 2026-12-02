class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 26, 'Idle Progress', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#0f172a',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.bankGold = 12400;
        this.ratePerHour = 6025;
        this.mineLevel = 3;
        this.pendingOffline = 48200;
        this.awayHours = 8;

        //  Left Panel: Always-Running Idle Mine
        this.add.rectangle(210, 300, 336, 408, 0x0f172a, 0.88).setStrokeStyle(2, 0x38bdf8);
        this.add.text(210, 124, 'AUTO GOLD MINE', {
            font: 'bold 18px Arial',
            fill: '#7dd3fc'
        }).setOrigin(0.5);

        this.bankText = this.add.text(210, 162, 'BANK: 12,400 G', {
            font: 'bold 22px Arial',
            fill: '#fde047'
        }).setOrigin(0.5);

        this.rateText = this.add.text(210, 194, 'EARNING: +6,025 G / hour (Lv. 3)', {
            font: '14px Arial',
            fill: '#86efac'
        }).setOrigin(0.5);

        //  Worker golem & active coin stream
        this.worker = this.add.image(162, 338, 'monsters', 'stonegolem').setScale(0.52);
        this.tweens.add({ targets: this.worker, y: 326, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

        this.mineCoin = this.add.image(275, 318, 'match3', 'Match3_Icon_28').setDisplaySize(54, 54);
        this.tweens.add({ targets: this.mineCoin, y: 298, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

        //  Upgrade Mine Button
        const upgBtn = this.add.rectangle(210, 444, 274, 48, 0x2563eb)
            .setStrokeStyle(2, 0x93c5fd)
            .setInteractive({ useHandCursor: true });
        this.upgLabel = this.add.text(210, 444, 'UPGRADE MINE (+2,500/hr)', {
            font: 'bold 14px Arial',
            fill: '#ffffff'
        }).setOrigin(0.5);
        upgBtn.on('pointerdown', () => this.upgradeMine());

        //  Right Panel: Offline "Welcome Back" Earnings Modal
        this.modal = this.add.container(582, 300);
        const modalBg = this.add.rectangle(0, 0, 356, 408, 0x1e1b4b, 0.94).setStrokeStyle(3, 0xfacc15);
        this.moonBadge = this.add.text(0, -166, '☾  AWAY FOR 8h 00m', {
            font: 'bold 15px Arial',
            fill: '#c4b5fd'
        }).setOrigin(0.5);
        this.welcomeTitle = this.add.text(0, -126, 'WELCOME BACK!', {
            font: 'bold 26px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.subLabel = this.add.text(0, -88, 'Your mine kept working while you slept:', {
            font: '13px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);

        this.payoutText = this.add.text(0, -26, '+0 G', {
            font: 'bold 42px Arial',
            fill: '#4ade80',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);

        //  Bouncing coins inside popup
        this.popupCoins = [];
        for (let i = 0; i < 5; i++)
        {
            const coin = this.add.image(-104 + i * 52, 54, 'match3', 'Match3_Icon_28').setDisplaySize(40, 40);
            this.tweens.add({
                targets: coin,
                y: 38,
                duration: 420,
                delay: i * 90,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });
            this.popupCoins.push(coin);
        }

        const collectBtn = this.add.rectangle(0, 114, 276, 48, 0x16a34a)
            .setStrokeStyle(2, 0x86efac)
            .setInteractive({ useHandCursor: true });
        this.collectLabel = this.add.text(0, 114, 'COLLECT OFFLINE GOLD', {
            font: 'bold 15px Arial',
            fill: '#ffffff'
        }).setOrigin(0.5);
        collectBtn.on('pointerdown', () => this.collectOffline());

        const awayBtn = this.add.rectangle(0, 168, 276, 36, 0x334155)
            .setStrokeStyle(1.5, 0x94a3b8)
            .setInteractive({ useHandCursor: true });
        const awayLabel = this.add.text(0, 168, '☾  SIMULATE AWAY (+8 HOURS)', {
            font: 'bold 13px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);
        awayBtn.on('pointerdown', () => this.simulateAway(8));

        this.modal.add([
            modalBg, this.moonBadge, this.welcomeTitle, this.subLabel,
            this.payoutText, ...this.popupCoins, collectBtn, this.collectLabel, awayBtn, awayLabel
        ]);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            lifespan: 550,
            speed: { min: 70, max: 210 },
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Gentle live tick every second while playing
        this.time.addEvent({
            delay: 1000,
            loop: true,
            callback: () =>
            {
                const tick = Math.max(2, Math.round(this.ratePerHour / 3600));
                this.bankGold += tick;
                this.bankText.setText(`BANK: ${this.bankGold.toLocaleString()} G`);
            }
        });

        this.add.text(400, 566, 'Click COLLECT to claim offline gold  |  Click SIMULATE AWAY (+8h) or UPGRADE MINE to scale passive income', {
            font: '14px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);

        //  Roll up initial offline haul right away so screenshot captures active welcome-back count-up
        this.rollCounter(0, this.pendingOffline);
    }

    rollCounter (from, to)
    {
        if (this.countTween)
        {
            this.countTween.stop();
        }
        this.countTween = this.tweens.addCounter({
            from,
            to,
            duration: 900,
            ease: 'Cubic.easeOut',
            onUpdate: (tw) =>
            {
                this.payoutText.setText(`+${Math.floor(tw.getValue()).toLocaleString()} G`);
            }
        });
    }

    collectOffline ()
    {
        if (this.pendingOffline <= 0)
        {
            this.simulateAway(8);
            return;
        }

        const gained = this.pendingOffline;
        this.bankGold += gained;
        this.pendingOffline = 0;
        this.bankText.setText(`BANK: ${this.bankGold.toLocaleString()} G`);
        this.payoutText.setText('COLLECTED ✓');
        this.collectLabel.setText('GO AWAY AGAIN (+8h)');

        this.sparks.explode(28, 582, 290);
        this.sparks.explode(18, 210, 162);
    }

    simulateAway (hours)
    {
        //  Brief sleeping Zzz animation before revealing the new Welcome Back total
        this.awayHours = hours;
        this.moonBadge.setText(`☾  SLEEPING... (${hours}h)`);
        this.welcomeTitle.setText('EARNING OFFLINE');

        for (let i = 0; i < 3; i++)
        {
            const z = this.add.text(560 + i * 24, 240, 'Z', {
                font: `bold ${18 + i * 5}px Arial`,
                fill: '#a5b4fc'
            }).setOrigin(0.5);
            this.tweens.add({ targets: z, y: 170, x: z.x + 28, alpha: 0, duration: 650, delay: i * 110, onComplete: () => z.destroy() });
        }

        this.time.delayedCall(550, () =>
        {
            this.pendingOffline = this.ratePerHour * hours;
            this.moonBadge.setText(`☾  AWAY FOR ${hours}h 00m`);
            this.welcomeTitle.setText('WELCOME BACK!');
            this.collectLabel.setText('COLLECT OFFLINE GOLD');
            this.rollCounter(0, this.pendingOffline);
            this.sparks.explode(20, 582, 260);
        });
    }

    upgradeMine ()
    {
        this.mineLevel++;
        this.ratePerHour += 2500;
        this.rateText.setText(`EARNING: +${this.ratePerHour.toLocaleString()} G / hour (Lv. ${this.mineLevel})`);
        this.sparks.explode(16, 210, 320);
        this.tweens.add({ targets: this.worker, scaleX: 0.62, scaleY: 0.62, duration: 130, yoyo: true });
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
