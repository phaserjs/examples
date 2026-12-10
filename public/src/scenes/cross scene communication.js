//  Three ways for Scenes to talk to each other. The Game Scene and the HUD Scene run side by side:
//
//  - The registry: the Game Scene writes the score and lives, and the HUD listens for them to change.
//  - Events: the Game Scene emits 'popped', and the HUD shows the points where the crate was.
//  - A direct call: the HUD's Shuffle button calls the Game Scene's shuffle method.
//
//  Click the crates for points. Red ones cost a life. With no lives left, click to play again: both
//  Scenes restart, and the HUD's listener counts stay at 1, because it removes its listeners on shutdown.

class Game extends Phaser.Scene
{
    constructor ()
    {
        super('Game');
    }

    preload ()
    {
        this.load.image('sky', 'assets/skies/sky4.png');
        this.load.image('crate', 'assets/sprites/crate.png');
    }

    create ()
    {
        //  The registry belongs to the game, not to this Scene, so every Scene sees the same values
        this.registry.set('score', 0);
        this.registry.set('lives', 3);
        this.registry.inc('round', 1);

        this.add.image(400, 300, 'sky');

        this.crates = [];

        for (let i = 0; i < 24; i++)
        {
            const crate = this.add.image(400, 340, 'crate');

            //  Every third crate is a bad one
            crate.setData('bad', i % 3 === 0);

            if (crate.getData('bad'))
            {
                crate.setTint(0xff5050);
            }

            this.crates.push(crate);
        }

        this.shuffle();

        this.input.on('gameobjectup', this.popCrate, this);

        //  Run the HUD alongside this Scene. If it's running already, launch restarts it
        this.scene.launch('HUD');
    }

    popCrate (pointer, crate)
    {
        if (this.registry.get('lives') === 0)
        {
            return;
        }

        crate.disableInteractive();

        this.tweens.add({
            targets: crate,
            scale: 0,
            angle: 180,
            duration: 200,
            ease: 'Back.easeIn',
            onComplete: () => crate.setVisible(false)
        });

        if (crate.getData('bad'))
        {
            this.registry.inc('lives', -1);

            this.events.emit('popped', crate.x, crate.y, 'OUCH', '#ff5050');
        }
        else
        {
            this.registry.inc('score', 10);

            this.events.emit('popped', crate.x, crate.y, '+10', '#ffffff');
        }
    }

    //  The HUD calls this directly. It brings back every crate and scatters them
    shuffle ()
    {
        for (const crate of this.crates)
        {
            this.tweens.killTweensOf(crate);

            crate.setVisible(true).setScale(1).setAngle(0).setInteractive();

            this.tweens.add({
                targets: crate,
                x: Phaser.Math.Between(60, 740),
                y: Phaser.Math.Between(140, 520),
                duration: 400,
                ease: 'Cubic.easeOut'
            });
        }
    }
}

class HUD extends Phaser.Scene
{
    constructor ()
    {
        super('HUD');
    }

    create ()
    {
        const gameScene = this.scene.get('Game');

        const style = { fontFamily: 'Arial Black', fontSize: '28px', color: '#ffffff', stroke: '#000000', strokeThickness: 6 };

        this.scoreText = this.add.text(20, 14, '', style);
        this.livesText = this.add.text(240, 14, '', style);

        //  A direct call: the HUD holds a reference to the Game Scene and calls one of its methods
        const shuffle = this.add.text(780, 14, 'SHUFFLE', { ...style, color: '#ffe066' }).setOrigin(1, 0);

        shuffle.setInteractive({ useHandCursor: true });
        shuffle.on('pointerup', () => gameScene.shuffle());

        //  The registry: listen for the two values the HUD shows
        this.registry.events.on('changedata-score', this.updateScore, this);
        this.registry.events.on('changedata-lives', this.updateLives, this);

        //  Events: listen to the Game Scene's own event emitter
        gameScene.events.on('popped', this.showPopped, this);

        //  The registry and the Game Scene both outlive this Scene, so take the listeners off when it shuts down
        this.events.once('shutdown', () =>
        {
            this.registry.events.off('changedata-score', this.updateScore, this);
            this.registry.events.off('changedata-lives', this.updateLives, this);

            gameScene.events.off('popped', this.showPopped, this);
        });

        this.updateScore(this.registry, this.registry.get('score'));
        this.updateLives(this.registry, this.registry.get('lives'));

        const counts = [
            this.registry.events.listenerCount('changedata-score'),
            this.registry.events.listenerCount('changedata-lives'),
            gameScene.events.listenerCount('popped')
        ];

        this.add.text(20, 572, `Round ${this.registry.get('round')}   Listeners: score ${counts[0]}, lives ${counts[1]}, popped ${counts[2]}`, {
            fontFamily: 'Arial', fontSize: '16px', color: '#ffffff', stroke: '#000000', strokeThickness: 4
        });
    }

    updateScore (parent, value)
    {
        this.scoreText.setText(`SCORE ${value}`);
    }

    updateLives (parent, value)
    {
        this.livesText.setText(`LIVES ${value}`);

        if (value === 0)
        {
            this.gameOver();
        }
    }

    showPopped (x, y, label, color)
    {
        //  Both Scenes use an unscrolled camera of the same size, so the Game's coordinates work here too
        const text = this.add.text(x, y, label, { fontFamily: 'Arial Black', fontSize: '24px', color, stroke: '#000000', strokeThickness: 5 }).setOrigin(0.5);

        this.tweens.add({
            targets: text,
            y: y - 60,
            alpha: 0,
            duration: 700,
            onComplete: () => text.destroy()
        });
    }

    gameOver ()
    {
        //  The HUD is above the Game in the Scene list, so it gets input first. This interactive panel
        //  takes every click, and the crates underneath it never hear about them
        const panel = this.add.rectangle(400, 300, 800, 600, 0x000000, 0.6).setInteractive();

        this.add.text(400, 280, 'GAME OVER', { fontFamily: 'Arial Black', fontSize: '64px', color: '#ff5050', stroke: '#000000', strokeThickness: 8 }).setOrigin(0.5);
        this.add.text(400, 350, 'Click to play again', { fontFamily: 'Arial Black', fontSize: '24px', color: '#ffffff' }).setOrigin(0.5);

        //  Restart the Game Scene. Its create method launches the HUD, which restarts this Scene too
        panel.once('pointerup', () => this.scene.get('Game').scene.restart());
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    parent: 'phaser-example',
    scene: [ Game, HUD ]
};

const game = new Phaser.Game(config);
