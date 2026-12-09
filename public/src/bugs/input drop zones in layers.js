//  this.input.sortDropZones now puts drop zones in a Layer in the order they're drawn, top first, as it does for those
//  in the Scene and in a Container. Before, the drop zones in a Layer weren't sorted, and always came after those in the
//  Scene, even when the Layer was drawn on top. So with topOnly set, dropping a sprite on a drop zone in a Layer, over
//  one in the Scene, dropped it on the one in the Scene underneath.
//
//  Drag the mushroom onto the boxes: the one drawn on top should light up.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('mushroom', 'assets/sprites/mushroom2.png');
    }

    create ()
    {
        const box = (x, y, color, name) =>
        {
            const zone = this.add.zone(x, y, 200, 200).setRectangleDropZone(200, 200).setName(name);
            const rect = this.add.rectangle(x, y, 200, 200, color, 0.8).setStrokeStyle(2, 0xffffff);

            zone.setData('rect', rect);

            return { zone, rect };
        };

        //  In the Scene, under the Layers
        const inScene = box(300, 300, 0x884444, 'scene');

        //  In a Layer, drawn on top of the Scene's box
        const layerA = this.add.layer();
        const inLayerA = box(380, 340, 0x448844, 'layer A');

        layerA.add([ inLayerA.rect, inLayerA.zone ]);

        //  In a second Layer, drawn on top of the first
        const layerB = this.add.layer();
        const inLayerB = box(460, 380, 0x444488, 'layer B');

        layerB.add([ inLayerB.rect, inLayerB.zone ]);

        //  Two zones in the first Layer, ordered by depth
        const lowerInA = this.add.zone(0, 0, 10, 10).setName('lower in A').setDepth(1);
        const upperInA = this.add.zone(0, 0, 10, 10).setName('upper in A').setDepth(2);

        layerA.add([ upperInA, lowerInA ]);

        const names = zones => this.input.sortDropZones(zones).map(zone => zone.name).join(', ');

        const checks = [
            { label: 'a Layer on top comes before the Scene', pass: names([ inScene.zone, inLayerA.zone ]) === 'layer A, scene' },
            { label: 'the top Layer comes first', pass: names([ inLayerA.zone, inLayerB.zone ]) === 'layer B, layer A' },
            { label: 'all three, top first', pass: names([ inScene.zone, inLayerA.zone, inLayerB.zone ]) === 'layer B, layer A, scene' },
            { label: 'depth counts in a Layer', pass: names([ lowerInA, upperInA ]) === 'upper in A, lower in A' }
        ];

        const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`);

        results.forEach((line, i) =>
        {
            const pass = line.startsWith('PASS');

            this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '16px', color: pass ? '#80ff80' : '#ff8080' });
        });

        window.auditResults = results;

        //  Drag the mushroom onto the boxes
        this.input.topOnly = true;

        const dropped = this.add.text(20, 560, 'Dropped on: nothing yet', { fontFamily: 'Courier', fontSize: '16px', color: '#ffffff' });
        const mushroom = this.add.image(680, 160, 'mushroom').setInteractive({ draggable: true });

        mushroom.on('drag', (pointer, dragX, dragY) => mushroom.setPosition(dragX, dragY));

        mushroom.on('dragenter', (pointer, zone) => zone.getData('rect').setStrokeStyle(6, 0xffff00));
        mushroom.on('dragleave', (pointer, zone) => zone.getData('rect').setStrokeStyle(2, 0xffffff));

        mushroom.on('drop', (pointer, zone) =>
        {
            zone.getData('rect').setStrokeStyle(2, 0xffffff);
            dropped.setText(`Dropped on: ${zone.name}`);
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
