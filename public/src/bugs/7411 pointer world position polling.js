//  #7411: Pointers are shared by all Scenes, and each Scene updates pointer.worldX/Y with its own Camera.
//  Here a UI Scene sits below the main Scene, so by the time update runs, worldX/Y come from the UI Camera.
//  The camera is scrolled so world 0x0 is in the middle of the screen. Click anywhere: the event value
//  and positionToCamera agree, while the polled worldX/Y are in the UI Camera's space.

class Example extends Phaser.Scene
{
    logPosition = false;
    point = new Phaser.Math.Vector2();

    create ()
    {
        this.cameras.main.setScroll(-this.scale.width / 2, -this.scale.height / 2);

        this.scene.launch('UI');
        this.scene.sendToBack('UI');

        this.add.circle(0, 0, 8, 0xff0000);

        this.text = this.add.text(-390, -290, 'Click anywhere');

        this.input.on(Phaser.Input.Events.POINTER_DOWN, pointer =>
        {
            this.eventLine = `Event: worldX ${pointer.worldX.toFixed(1)} worldY ${pointer.worldY.toFixed(1)}`;
            this.logPosition = true;
        });
    }

    update ()
    {
        if (this.logPosition)
        {
            const pointer = this.input.activePointer;

            const pollLine = `Polled worldX/Y: ${pointer.worldX.toFixed(1)}, ${pointer.worldY.toFixed(1)} (from the UI Scene Camera)`;

            //  Get the position for this Scene's Camera
            pointer.positionToCamera(this.cameras.main, this.point);

            const cameraLine = `positionToCamera: ${this.point.x.toFixed(1)}, ${this.point.y.toFixed(1)}`;

            this.text.setText([ this.eventLine, pollLine, cameraLine ]);

            window.pointerResult = [ this.eventLine, pollLine, cameraLine ];

            this.logPosition = false;
        }
    }
}

class UI extends Phaser.Scene
{
    constructor ()
    {
        super({ key: 'UI' });
    }

    create ()
    {
        this.add.rectangle(760, 40, 60, 60, 0x00ff00).setInteractive();
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    scene: [ Example, UI ]
};

const game = new Phaser.Game(config);
