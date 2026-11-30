"""Admit separately bound Node and browser records for IV40–42."""

import json
import sys
from admission import admit

def main():
    payload = json.load(sys.stdin)
    if type(payload) is not dict or list(payload) != ['chapter', 'state', 'node', 'browser']:
        raise ValueError('expected chapter, independent state, Node record and browser record')
    chapter = payload['chapter']
    if type(chapter) is not int or chapter not in (40, 41, 42):
        raise ValueError('invalid chapter')
    if type(payload['state']) is not dict:
        raise ValueError('independent state required')
    n = admit(chapter, payload['state'], payload['node'])
    b = admit(chapter, payload['state'], payload['browser'])
    print(json.dumps({'nodeLeaves': n, 'browserLeaves': b}, allow_nan=False))
if __name__ == '__main__':
    main()
