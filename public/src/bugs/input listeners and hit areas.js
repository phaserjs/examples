//  Five input fixes, each checked below:
//
//  1. Stopping a Scene no longer removes the game blur listener of the Keyboard Plugin of every other Scene. Before,
//     once another Scene had stopped, a key held down when the window lost focus stayed down in this Scene.
//  2. Container.remove now removes the destroy listener it added to the child. Before, it removed the wrong one, so
//     the Container was still told when a child it no longer held was destroyed.
//  3. this.input.setHitArea now sets the hit area of a Game Object which is already interactive. Before, it kept the
//     old hit area.
//  4. removeInteractive then setInteractive, in the same frame, now leaves the Game Object interactive. Before, the
//     queued removal ran on the next frame and took away its new input, so it had none.
//  5. this.input.forceOutState now sends a pointerout listener (pointer, event), as a real pointerout does. Before, it
//     sent (pointer, localX, localY, event), so the event argument was a number.

class Other extends Phaser.Scene
{
    constructor ()
    {
        super('Other');
    }

    create ()
    {
        //  Has a Keyboard Plugin of its own, and stops straight away
        this.input.keyboard.addKey('SPACE');

        this.scene.stop();
    }
}

class Example extends Phaser.Scene
{
    constructor ()
    {
        super('Example');
    }

    preload ()
    {
        this.load.image('mushroom', 'assets/sprites/mushroom2.png');
    }

    create ()
    {
        this.checks = [];

        //  2. Container.remove
        const container = this.add.container(0, 0);
        const child = this.add.image(0, 0, 'mushroom').setVisible(false);
        const destroyListeners = child.listenerCount(Phaser.GameObjects.Events.DESTROY);

        for (let i = 0; i < 5; i++)
        {
            container.add(child);
            container.remove(child);
        }

        this.check('Container.remove left no destroy listener on the child', child.listenerCount(Phaser.GameObjects.Events.DESTROY) === destroyListeners);

        //  3. setHitArea on an interactive Game Object
        const circle = new Phaser.Geom.Circle(50, 50, 50);
        const target = this.add.image(200, 400, 'mushroom').setInteractive();

        this.input.setHitArea(target, circle, Phaser.Geom.Circle.Contains);

        this.check('setHitArea set the new hit area', target.input.hitArea === circle && target.input.hitAreaCallback === Phaser.Geom.Circle.Contains);

        //  4. removeInteractive then setInteractive, in the same frame
        this.toggled = this.add.image(400, 400, 'mushroom').setInteractive();

        //  5. forceOutState
        const hovered = this.add.image(600, 400, 'mushroom').setInteractive();
        let outArgs = null;

        hovered.on('pointerout', (pointer, event) =>
        {
            outArgs = { pointer, event };
        });

        this.input.forceOutState(this.input.activePointer, hovered);

        this.check('forceOutState sent pointerout an event object', outArgs !== null && typeof outArgs.event === 'object' && typeof outArgs.event.stopPropagation === 'function');

        //  1. The Keyboard Plugin and the game blur event
        this.space = this.input.keyboard.addKey('SPACE');

        this.scene.get('Other').events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
        {
            //  Wait a frame, so the other Scene has finished shutting down
            this.time.delayedCall(0, () => this.afterOtherStopped());
        });

        this.scene.launch('Other');

        this.time.delayedCall(0, () =>
        {
            //  A frame later, which is when the queued removal used to run
            this.toggled.removeInteractive();
            this.toggled.setInteractive();

            this.time.delayedCall(0, () =>
            {
                this.check('setInteractive straight after removeInteractive left it interactive', !!this.toggled.input && this.toggled.input.enabled);
            });
        });

        this.add.text(20, 560, 'The mushrooms: a circle hit area, removed and set again, forced out', { fontFamily: 'Courier', fontSize: '16px', color: '#ffffff' });
    }

    afterOtherStopped ()
    {
        //  As if Space was down when the window lost focus
        this.space.isDown = true;

        this.game.events.emit(Phaser.Core.Events.BLUR);

        this.check('the blur event reset the keys of this Scene after another Scene stopped', !this.space.isDown);

        this.time.delayedCall(100, () => this.showResults());
    }

    check (label, pass)
    {
        this.checks.push(`${pass ? 'PASS' : 'FAIL'}: ${label}`);
    }

    showResults ()
    {
        this.checks.forEach((line, i) =>
        {
            const pass = line.startsWith('PASS');

            this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '14px', color: pass ? '#80ff80' : '#ff8080' });
        });

        window.auditResults = this.checks;
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    scene: [ Example, Other ]
};

const game = new Phaser.Game(config);
