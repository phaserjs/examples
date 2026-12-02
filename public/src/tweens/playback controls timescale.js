class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('ship', 'assets/sprites/shmup-ship2.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 32, 'Tween Playback Controls: Pause, Resume, Restart & timeScale', {
            fontFamily: 'Arial',
            fontSize: '21px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Track line
        this.add.line(400, 250, 0, 0, 560, 0, 0x4488cc, 0.5).setLineWidth(3);
        this.add.circle(120, 250, 8, 0x55ccff);
        this.add.circle(680, 250, 8, 0xffaa44);

        this.ship = this.add.sprite(120, 250, 'ship').setScale(2.2);

        this.mainTween = this.tweens.add({
            targets: this.ship,
            x: 680,
            duration: 2400,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
            onYoyo: () => this.ship.setFlipX(true),
            onRepeat: () => this.ship.setFlipX(false)
        });

        //  Progress bar visualizing tween.totalProgress
        this.add.rectangle(400, 355, 520, 18, 0x0b1628).setStrokeStyle(2, 0x66aaff);
        this.progBar = this.add.rectangle(142, 355, 0, 14, 0x44eeaa).setOrigin(0, 0.5);

        this.info = this.add.text(400, 398, '', {
            fontFamily: 'monospace',
            fontSize: '16px',
            color: '#ffee88'
        }).setOrigin(0.5);

        const buttons = [
            { x: 130, label: 'Pause', fn: () => this.mainTween.pause() },
            { x: 245, label: 'Resume', fn: () => this.mainTween.resume() },
            { x: 365, label: 'Restart', fn: () => { this.ship.setFlipX(false); this.mainTween.restart(); } },
            { x: 485, label: '0.3x Slow', fn: () => this.mainTween.timeScale = 0.3 },
            { x: 590, label: '1.0x Norm', fn: () => this.mainTween.timeScale = 1.0 },
            { x: 695, label: '2.5x Fast', fn: () => this.mainTween.timeScale = 2.5 }
        ];

        for (const b of buttons)
        {
            const btn = this.add.text(b.x, 490, b.label, {
                fontFamily: 'Arial',
                fontSize: '15px',
                fontStyle: 'bold',
                color: '#ffffff',
                backgroundColor: '#1f446e',
                padding: { x: 12, y: 9 }
            }).setOrigin(0.5).setInteractive({ useHandCursor: true });

            btn.on('pointerover', () => btn.setBackgroundColor('#346da8'));
            btn.on('pointerout', () => btn.setBackgroundColor('#1f446e'));
            btn.on('pointerdown', b.fn);
        }
    }

    update ()
    {
        const p = this.mainTween.progress;
        this.progBar.width = 516 * p;
        this.info.setText(
            `State: ${this.mainTween.isPaused() ? 'PAUSED' : 'PLAYING'}  |  ` +
            `timeScale: ${this.mainTween.timeScale.toFixed(1)}x  |  ` +
            `progress: ${Math.round(p * 100)}%`
        );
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
