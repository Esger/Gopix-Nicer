import {
    inject,
    bindable
} from 'aurelia-framework';
import {
    EventAggregator
} from 'aurelia-event-aggregator';

@inject(EventAggregator)

export class KeyInputService {

    constructor(eventAggregator) {
        this._ea = eventAggregator;
        this._keys = {
            'enter': 13,
            'space': 32,
            'left': 37,
            'up': 38,
            'right': 39,
            'down': 40
        };
        document.addEventListener('keydown', (event) => { this.handleKeyInput(event); }, true);
    }

    handleKeyInput(event) {
        let keycode = event.keyCode || event.which; // also for cross-browser compatible
        switch (keycode) {
            case this._keys.left:
                this._ea.publish('keyPressed', 'left');
                break;
            case this._keys.up:
                this._ea.publish('keyPressed', 'up');
                break;
            case this._keys.right:
                this._ea.publish('keyPressed', 'right');
                break;
            case this._keys.down:
                this._ea.publish('keyPressed', 'down');
                break;
            case this._keys.enter:
                this._ea.publish('game', { 'type': 'start', 'player': 'white' });
                break;
            case this._keys.space:
                this._ea.publish('game', { 'type': 'start', 'player': 'white' });
                break;
        }
        return true;
    }

}
