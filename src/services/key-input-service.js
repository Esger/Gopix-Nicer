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
        document.addEventListener('keydown', (event) => { this.handleKeyInput(event); }, true);
    }

    handleKeyInput(event) {
        const key = event.key.toLowerCase();
        switch (true) {
            case key == 'arrowleft' || key == 'a':
                this._ea.publish('keyPressed', 'left');
                break;
            case key == 'arrowup' || key == 'w':
                this._ea.publish('keyPressed', 'up');
                break;
            case key == 'arrowright' || key == 'd':
                this._ea.publish('keyPressed', 'right');
                break;
            case key == 'arrowdown' || key == 's':
                this._ea.publish('keyPressed', 'down');
                break;
            case key == 'enter':
                this._ea.publish('game', { 'type': 'start', 'player': 'black' });
                break;
            case key == 'space':
                this._ea.publish('game', { 'type': 'start', 'player': 'white' });
                break;
        }
        return true;
    }

}
