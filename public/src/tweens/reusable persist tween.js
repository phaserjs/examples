class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky2.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.image('heart', 'assets/sprites/heart.png');
        this.load.image('diamond', 'assets/sprites/diamond.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 34, 'Reusable Persistent Tweens (persist: true + restart)', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const items = [
            { x: 200, key: 'star', label: 'Spin & Pop', props: { angle: 360, scale: 1.6 } },
            { x: 400, key: 'heart', label: 'Pulse Beat', props: { scale: 1.45 } },
            { x: 600, key: 'diamond', label: 'Hop & Flash', props: { y: 215, scale: 2.2 } }
        ];

        this.replays = 0;
        this.counterText = this.add.text(400, 515, 'Replays: 0  |  Allocated Tweens: 3 (never re-created!)', {
            fontFamily: 'monospace',
            fontSize: '16px',
            color: '#88ffcc'
        }).setOrigin(0.5);

        this.persistedTweens = [];

        for (const item of items)
        {
            const sprite = this.add.sprite(item.x, 300, item.key)
                .setScale(item.key === 'diamond' ? 1.8 : 1.1)
                .setInteractive({ useHandCursor: true });

            //  persist: true prevents the TweenManager from destroying the tween on completion
            const tween = this.tweens.add({
                targets: sprite,
                ...item.props,
                duration: 320,
                yoyo: true,
                ease: 'Back.easeOut',
                persist: true,
                paused: true
            });

            this.persistedTweens.push(tween);

            sprite.on('pointerdown', () =>
            {
                tween.restart();
                this.replays++;
                this.counterText.setText(
                    `Replays: ${this.replays}  |  Active+Persisted Tweens in Manager: ${this.tweens.tweens.length}`
                );
            });

            this.add.text(item.x, 420, `${item.label}\n(Click to restart)`, {
                fontFamily: 'Arial',
                fontSize: '15px',
                color: '#ddeeff',
                align: 'center'
            }).setOrigin(0.5);
        }

        //  Fire the middle tween once immediately
        this.persistedTweens[1].restart();

        this.add.text(400, 560, 'Click any icon repeatedly — zero garbage allocation because persist: true reuses the same Tween', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#aaaaaa'
        }).setOrigin(0.5);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#120820',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
