class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x64748b);
        this.add.rectangle(400, 566, 800, 68, 0x090d16, 0.92);

        this.add.text(400, 26, 'Inventory Limits', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Left Backpack Panel (6 slots, 20 kg max weight)
        this.bagBorder = this.add.rectangle(236, 300, 404, 444, 0x0f172a, 0.92).setStrokeStyle(3, 0x38bdf8);
        this.add.text(236, 98, 'BACKPACK  (MAX 6 SLOTS  |  20 KG)', {
            font: 'bold 15px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);

        //  Right Dungeon Floor Panel
        this.add.rectangle(614, 300, 306, 444, 0x0f172a, 0.92).setStrokeStyle(2, 0x64748b);
        this.add.text(614, 98, 'DUNGEON FLOOR LOOT', {
            font: 'bold 15px Arial',
            fill: '#fde047'
        }).setOrigin(0.5);
        this.add.image(614, 174, 'monsters', 'swashbuckler').setScale(0.76);

        this.maxSlots = 6;
        this.maxWeight = 20;

        this.bagItems = [
            { name: 'Apple', frame: 'Match3_Icon_10', value: 10, weight: 3 },
            { name: 'Amber', frame: 'Match3_Icon_21', value: 35, weight: 3 },
            { name: 'Emerald', frame: 'Match3_Icon_18', value: 45, weight: 2 },
            { name: 'Pie', frame: 'Match3_Icon_03', value: 15, weight: 4 },
            { name: 'Sapphire', frame: 'Match3_Icon_31', value: 50, weight: 3 },
            { name: 'Gold Coin', frame: 'Match3_Icon_28', value: 30, weight: 2 }
        ];

        this.floorItems = [
            { name: 'Diamond', frame: 'Match3_Icon_19', value: 95, weight: 4 },
            { name: 'Ruby', frame: 'Match3_Icon_17', value: 70, weight: 3 }
        ];

        //  Build 3x2 backpack slot views
        this.slotViews = [];
        for (let i = 0; i < this.maxSlots; i++)
        {
            const col = i % 3;
            const row = Math.floor(i / 3);
            const sx = 108 + col * 128;
            const sy = 186 + row * 124;

            const box = this.add.rectangle(sx, sy, 114, 110, 0x1e293b)
                .setStrokeStyle(2, 0x475569)
                .setInteractive({ useHandCursor: true });
            const icon = this.add.image(sx, sy - 18, 'match3', 'Match3_Icon_10').setDisplaySize(46, 46);
            const nameTxt = this.add.text(sx, sy + 18, '', { font: 'bold 13px Arial', fill: '#f8fafc' }).setOrigin(0.5);
            const statTxt = this.add.text(sx, sy + 37, '', { font: '12px Arial', fill: '#fde047' }).setOrigin(0.5);

            box.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.dropItem(i);
            });

            this.slotViews.push({ sx, sy, box, icon, nameTxt, statTxt });
        }

        //  Build 3 clickable ground loot rows
        this.floorViews = [];
        for (let i = 0; i < 3; i++)
        {
            const fy = 268 + i * 82;
            const card = this.add.rectangle(614, fy, 274, 70, 0x1e293b)
                .setStrokeStyle(2, 0x475569)
                .setInteractive({ useHandCursor: true });
            const icon = this.add.image(512, fy, 'match3', 'Match3_Icon_19').setDisplaySize(42, 42);
            const nameTxt = this.add.text(546, fy - 13, '', { font: 'bold 14px Arial', fill: '#f8fafc' }).setOrigin(0, 0.5);
            const statTxt = this.add.text(546, fy + 13, '', { font: '13px Arial', fill: '#fde047' }).setOrigin(0, 0.5);
            const badge = this.add.text(738, fy, 'TAKE', {
                font: 'bold 12px Arial',
                fill: '#4ade80'
            }).setOrigin(1, 0.5);

            card.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.pickupItem(i);
            });

            this.floorViews.push({ fy, card, icon, nameTxt, statTxt, badge });
        }

        //  Weight bar & Bag status text
        this.weightGfx = this.add.graphics();
        this.statsText = this.add.text(236, 404, '', {
            font: 'bold 13px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);

        this.alertText = this.add.text(236, 488, '', {
            font: 'bold 14px Arial',
            fill: '#f87171'
        }).setOrigin(0.5);

        this.autoDemo = true;
        this.refreshUI();

        //  Cycle dropping cheap items to pick up rare treasure in auto-demo
        this.time.addEvent({
            delay: 2400,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                if (this.bagItems.length >= this.maxSlots)
                {
                    let minIdx = 0;
                    for (let i = 1; i < this.bagItems.length; i++)
                    {
                        if (this.bagItems[i].value < this.bagItems[minIdx].value)
                        {
                            minIdx = i;
                        }
                    }
                    this.dropItem(minIdx);
                }
                else if (this.floorItems.length > 0)
                {
                    let maxIdx = 0;
                    for (let i = 1; i < this.floorItems.length; i++)
                    {
                        if (this.floorItems[i].value > this.floorItems[maxIdx].value)
                        {
                            maxIdx = i;
                        }
                    }
                    this.pickupItem(maxIdx);
                }
            }
        });

        this.add.text(400, 570, 'Click any Backpack slot to DROP it  |  Click Dungeon Floor loot to PICK UP (6 slots & 20 kg limit)', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    getTotalWeight ()
    {
        return this.bagItems.reduce((sum, item) => sum + item.weight, 0);
    }

    getTotalValue ()
    {
        return this.bagItems.reduce((sum, item) => sum + item.value, 0);
    }

    dropItem (slotIdx)
    {
        if (slotIdx >= this.bagItems.length)
        {
            return;
        }
        const [ item ] = this.bagItems.splice(slotIdx, 1);
        this.floorItems.push(item);
        const v = this.slotViews[slotIdx];
        this.floatMsg(v.sx, v.sy - 20, `DROPPED ${item.name.toUpperCase()}`, '#94a3b8');
        this.refreshUI();
    }

    pickupItem (floorIdx)
    {
        if (floorIdx >= this.floorItems.length)
        {
            return;
        }
        const item = this.floorItems[floorIdx];
        if (this.bagItems.length >= this.maxSlots)
        {
            this.floatMsg(236, 300, 'BAG FULL! DROP ONE FIRST!', '#f87171');
            this.tweens.add({ targets: this.bagBorder, x: 244, duration: 50, yoyo: true, repeat: 2 });
            return;
        }
        if (this.getTotalWeight() + item.weight > this.maxWeight)
        {
            this.floatMsg(236, 300, 'TOO HEAVY! OVER 20 KG!', '#fbbf24');
            this.tweens.add({ targets: this.bagBorder, x: 244, duration: 50, yoyo: true, repeat: 2 });
            return;
        }

        this.floorItems.splice(floorIdx, 1);
        this.bagItems.push(item);
        this.floatMsg(614, this.floorViews[floorIdx].fy - 20, `+${item.name.toUpperCase()} (${item.value}G)`, '#4ade80');
        this.refreshUI();
    }

    refreshUI ()
    {
        const totalW = this.getTotalWeight();
        const totalV = this.getTotalValue();
        const full = this.bagItems.length >= this.maxSlots;

        this.bagBorder.setStrokeStyle(3, full ? 0xef4444 : 0x38bdf8);

        this.slotViews.forEach((v, i) =>
        {
            const item = this.bagItems[i];
            if (item)
            {
                v.box.setFillStyle(0x1e293b).setStrokeStyle(2, full ? 0xf59e0b : 0x38bdf8);
                v.icon.setTexture('match3', item.frame).setDisplaySize(46, 46).setVisible(true);
                v.nameTxt.setText(item.name);
                v.statTxt.setText(`${item.value}G · ${item.weight}kg`);
            }
            else
            {
                v.box.setFillStyle(0x0b1220).setStrokeStyle(2, 0x334155);
                v.icon.setVisible(false);
                v.nameTxt.setText('EMPTY');
                v.statTxt.setText('');
            }
        });

        this.floorViews.forEach((v, i) =>
        {
            const item = this.floorItems[i];
            if (item)
            {
                const fits = !full && (totalW + item.weight <= this.maxWeight);
                v.card.setVisible(true).setStrokeStyle(2, fits ? 0x22c55e : 0xef4444);
                v.icon.setTexture('match3', item.frame).setDisplaySize(42, 42).setVisible(true);
                v.nameTxt.setText(item.name).setVisible(true);
                v.statTxt.setText(`${item.value} G   |   ${item.weight} kg`).setVisible(true);
                v.badge.setText(fits ? 'PICK UP' : 'BLOCKED').setColor(fits ? '#4ade80' : '#f87171').setVisible(true);
            }
            else
            {
                v.card.setVisible(false);
                v.icon.setVisible(false);
                v.nameTxt.setVisible(false);
                v.statTxt.setVisible(false);
                v.badge.setVisible(false);
            }
        });

        this.statsText.setText(`SLOTS: ${this.bagItems.length}/${this.maxSlots}   |   WEIGHT: ${totalW}/${this.maxWeight} KG   |   VALUE: ${totalV} G`);

        //  Draw weight bar
        this.weightGfx.clear();
        const bx = 66;
        const by = 430;
        const bw = 340;
        const ratio = Math.min(1, totalW / this.maxWeight);
        this.weightGfx.fillStyle(0x1e293b, 1);
        this.weightGfx.fillRoundedRect(bx, by, bw, 20, 6);
        this.weightGfx.fillStyle(ratio >= 0.85 ? 0xef4444 : 0x38bdf8, 1);
        this.weightGfx.fillRoundedRect(bx + 3, by + 3, (bw - 6) * ratio, 14, 4);

        if (full)
        {
            this.alertText.setText('BAG FULL! CLICK A SLOT TO DROP ONE').setColor('#f87171');
        }
        else
        {
            this.alertText.setText('SPACE FREE — PICK UP BETTER LOOT!').setColor('#4ade80');
        }
    }

    floatMsg (x, y, text, color)
    {
        const t = this.add.text(x, y, text, {
            font: 'bold 16px Arial',
            fill: color,
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: t, y: y - 36, alpha: 0, duration: 750, onComplete: () => t.destroy() });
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
