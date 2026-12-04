class Example extends Phaser.Scene
{
    slots = [];
    items = [];
    statusText;

    preload ()
    {
        this.load.image('orbBlue', 'assets/sprites/orb-blue.png');
        this.load.image('orbGreen', 'assets/sprites/orb-green.png');
        this.load.image('orbRed', 'assets/sprites/orb-red.png');
        this.load.image('star', 'assets/sprites/star.png');
    }

    create ()
    {
        this.add.text(400, 22, 'Zone: Drag & Drop Inventory Slots (setRectangleDropZone)', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 48, 'Drag any item below into the 4 rectangular Zone slots — zones highlight on hover and snap items in', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        const slotLabels = [ 'SLOT 1', 'SLOT 2', 'SLOT 3', 'SLOT 4' ];

        for (let i = 0; i < 4; i++)
        {
            const sx = 160 + i * 160;
            const sy = 210;

            const zone = this.add.zone(sx, sy, 128, 128).setRectangleDropZone(128, 128);
            zone.setData({ index: i, occupant: null });

            const frame = this.add.rectangle(sx, sy, 128, 128, 0x162033)
                .setStrokeStyle(2, 0x3b4e6e);

            this.add.text(sx, sy - 80, slotLabels[i], {
                fontFamily: 'monospace',
                fontSize: '12px',
                fontStyle: 'bold',
                color: '#7dd3fc'
            }).setOrigin(0.5);

            this.slots.push({ zone, frame });
        }

        //  Item tray at bottom.
        this.add.rectangle(400, 430, 620, 124, 0x131b2b).setStrokeStyle(1, 0x2b3b54);
        this.add.text(400, 352, 'ITEM TRAY (DRAG ITEMS INTO SLOTS)', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#94a3b8'
        }).setOrigin(0.5);

        const itemSpecs = [
            { key: 'orbBlue', name: 'Sapphire Orb', scale: 2.8 },
            { key: 'orbGreen', name: 'Emerald Orb', scale: 2.8 },
            { key: 'orbRed', name: 'Ruby Orb', scale: 2.8 },
            { key: 'star', name: 'Gold Star', scale: 0.72 }
        ];

        for (let i = 0; i < itemSpecs.length; i++)
        {
            const spec = itemSpecs[i];
            const ix = 190 + i * 140;
            const iy = 430;

            const sprite = this.add.image(ix, iy, spec.key)
                .setScale(spec.scale)
                .setInteractive({ draggable: true, useHandCursor: true })
                .setDepth(10);

            sprite.setData({
                name: spec.name,
                homeX: ix,
                homeY: iy,
                slotIndex: -1
            });

            this.items.push(sprite);
        }

        //  Pre-place the first item into Slot 1 so the layout demonstrates a filled slot immediately.
        this.placeInSlot(this.items[0], this.slots[0]);

        this.statusText = this.add.text(400, 548, 'Drag items into slots  |  R: reset tray', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#ffd166'
        }).setOrigin(0.5);

        this.input.on('dragstart', (pointer, gameObject) =>
        {
            gameObject.setDepth(20);
            const prevIdx = gameObject.getData('slotIndex');
            if (prevIdx !== -1)
            {
                this.slots[prevIdx].zone.setData('occupant', null);
                this.slots[prevIdx].frame.setFillStyle(0x162033).setStrokeStyle(2, 0x3b4e6e);
                gameObject.setData('slotIndex', -1);
            }
        });

        this.input.on('drag', (pointer, gameObject, dragX, dragY) =>
        {
            gameObject.setPosition(dragX, dragY);
        });

        this.input.on('dragenter', (pointer, gameObject, dropZone) =>
        {
            const slot = this.slots[dropZone.getData('index')];
            slot.frame.setFillStyle(0x1d3557).setStrokeStyle(3, 0x38bdf8);
        });

        this.input.on('dragleave', (pointer, gameObject, dropZone) =>
        {
            const idx = dropZone.getData('index');
            const occupied = Boolean(dropZone.getData('occupant'));
            this.slots[idx].frame
                .setFillStyle(occupied ? 0x132e26 : 0x162033)
                .setStrokeStyle(2, occupied ? 0x4ade80 : 0x3b4e6e);
        });

        this.input.on('drop', (pointer, gameObject, dropZone) =>
        {
            const slot = this.slots[dropZone.getData('index')];
            const existing = dropZone.getData('occupant');

            if (existing && existing !== gameObject)
            {
                this.returnHome(existing);
            }

            this.placeInSlot(gameObject, slot);
            this.statusText.setText(`Dropped ${gameObject.getData('name')} into SLOT ${dropZone.getData('index') + 1}!`);
        });

        this.input.on('dragend', (pointer, gameObject, dropped) =>
        {
            gameObject.setDepth(10);
            if (!dropped)
            {
                this.returnHome(gameObject);
            }
        });

        this.input.keyboard.on('keydown-R', () =>
        {
            for (const item of this.items)
            {
                const idx = item.getData('slotIndex');
                if (idx !== -1)
                {
                    this.slots[idx].zone.setData('occupant', null);
                    this.slots[idx].frame.setFillStyle(0x162033).setStrokeStyle(2, 0x3b4e6e);
                }
                this.returnHome(item);
            }
            this.statusText.setText('Inventory reset! Drag any item into a Zone slot');
        });
    }

    placeInSlot (item, slot)
    {
        item.setPosition(slot.zone.x, slot.zone.y);
        item.setData('slotIndex', slot.zone.getData('index'));
        slot.zone.setData('occupant', item);
        slot.frame.setFillStyle(0x132e26).setStrokeStyle(2.5, 0x4ade80);
    }

    returnHome (item)
    {
        item.setData('slotIndex', -1);
        this.tweens.add({
            targets: item,
            x: item.getData('homeX'),
            y: item.getData('homeY'),
            duration: 200,
            ease: 'Back.easeOut'
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e1420',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
