class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('apple', 'assets/sprites/apple.png');
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.image('heart', 'assets/sprites/heart.png');
        this.load.image('star', 'assets/sprites/star.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 32, 'Drag & Drop RPG Inventory Slots with Snap-Back', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Create 4 equipment DropZones across the top row
        const slotNames = [ 'WEAPON', 'RELIC', 'POTION', 'CHARM' ];
        this.slots = [];

        slotNames.forEach((name, i) =>
        {
            const x = 160 + i * 160;
            const y = 200;

            const box = this.add.rectangle(x, y, 118, 118, 0x162436, 0.9)
                .setStrokeStyle(3, 0x5588bb);

            this.add.text(x, y - 76, name, {
                fontFamily: 'Arial',
                fontSize: '14px',
                fontStyle: 'bold',
                color: '#aaddff'
            }).setOrigin(0.5);

            //  Interactive DropZone aligned with the visual slot box
            const zone = this.add.zone(x, y, 118, 118).setRectangleDropZone(118, 118);
            zone.setData({ box, name, occupant: null });
            this.slots.push(zone);
        });

        //  Draggable loot items along the bottom tray
        const items = [
            { key: 'star', label: 'Star Relic' },
            { key: 'diamond', label: 'Blue Gem' },
            { key: 'heart', label: 'Life Charm' },
            { key: 'apple', label: 'Red Apple' }
        ];

        items.forEach((it, i) =>
        {
            const startX = 160 + i * 160;
            const startY = 430;

            this.add.rectangle(startX, startY, 96, 96, 0x121822, 0.7).setStrokeStyle(1, 0x3a4a60);

            const sprite = this.add.sprite(startX, startY, it.key)
                .setDisplaySize(64, 64)
                .setDepth(5)
                .setInteractive({ draggable: true, useHandCursor: true });

            sprite.setData({ homeX: startX, homeY: startY, label: it.label, slot: null });
        });

        this.status = this.add.text(400, 548, 'Drag any item into a slot above — dropping outside snaps it back smoothly', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#ffee88'
        }).setOrigin(0.5);

        this.input.on('dragstart', (pointer, obj) =>
        {
            obj.setDepth(20);
            obj.setScale(obj.scaleX * 1.15);
        });

        this.input.on('drag', (pointer, obj, dragX, dragY) =>
        {
            obj.setPosition(dragX, dragY);
        });

        this.input.on('dragenter', (pointer, obj, dropZone) =>
        {
            dropZone.getData('box').setStrokeStyle(4, 0xffee44);
        });

        this.input.on('dragleave', (pointer, obj, dropZone) =>
        {
            dropZone.getData('box').setStrokeStyle(3, 0x5588bb);
        });

        this.input.on('drop', (pointer, obj, dropZone) =>
        {
            //  Free any previous slot held by this item
            const oldSlot = obj.getData('slot');
            if (oldSlot)
            {
                oldSlot.setData('occupant', null);
            }

            //  If slot already occupied, send previous item home
            const existing = dropZone.getData('occupant');
            if (existing && existing !== obj)
            {
                existing.setData('slot', null);
                this.tweens.add({ targets: existing, x: existing.getData('homeX'), y: existing.getData('homeY'), duration: 200, ease: 'Back.easeOut' });
            }

            dropZone.setData('occupant', obj);
            dropZone.getData('box').setStrokeStyle(3, 0x55ee88);
            obj.setData('slot', dropZone);
            obj.setPosition(dropZone.x, dropZone.y);

            this.status.setText(`Equipped ${obj.getData('label')} into ${dropZone.getData('name')} slot!`);
        });

        this.input.on('dragend', (pointer, obj, dropped) =>
        {
            obj.setDepth(5);
            obj.setDisplaySize(64, 64);

            if (!dropped)
            {
                const oldSlot = obj.getData('slot');
                if (oldSlot)
                {
                    oldSlot.setData('occupant', null);
                    oldSlot.getData('box').setStrokeStyle(3, 0x5588bb);
                    obj.setData('slot', null);
                }

                //  Snap back smoothly to origin tray
                this.tweens.add({
                    targets: obj,
                    x: obj.getData('homeX'),
                    y: obj.getData('homeY'),
                    duration: 220,
                    ease: 'Back.easeOut'
                });
                this.status.setText(`Returned ${obj.getData('label')} to tray`);
            }
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e26',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
