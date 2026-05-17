const protobuf = require('protobufjs');
const path = require('path');

let root;
protobuf.load(path.join(__dirname, '../network/packets.proto'), (err, res) => {
    if (err) throw err;
    root = res;
    console.log('[Security] Protocol Buffer schema loaded.');
});

// 2. CLIENT-SIDE CRYPTOGRAPHIC OBFUSCATION: Rolling XOR
function xorCipher(buffer, seed) {
    const key = String(seed);
    const result = Buffer.alloc(buffer.length);
    for (let i = 0; i < buffer.length; i++) {
        result[i] = buffer[i] ^ key.charCodeAt(i % key.length);
    }
    return result;
}

function encodePacket(type, messageData, seed) {
    if (!root) return null;
    const MessageType = root.lookupType(`rts.${type}`);
    const errMsg = MessageType.verify(messageData);
    if (errMsg) throw Error(errMsg);

    const message = MessageType.create(messageData);
    const buffer = MessageType.encode(message).finish();
    
    // Wrap in envelope
    const Envelope = root.lookupType('rts.PacketEnvelope');
    const envelope = Envelope.create({ type, payload: buffer });
    const finalBuffer = Envelope.encode(envelope).finish();

    return xorCipher(finalBuffer, seed);
}

function decodePacket(encryptedBuffer, seed) {
    if (!root) return null;
    const buffer = xorCipher(encryptedBuffer, seed);
    
    try {
        const Envelope = root.lookupType('rts.PacketEnvelope');
        const envelope = Envelope.decode(buffer);
        
        const MessageType = root.lookupType(`rts.${envelope.type}`);
        const message = MessageType.decode(envelope.payload);
        
        return { type: envelope.type, data: MessageType.toObject(message) };
    } catch (err) {
        throw new Error('MALICIOUS_PACKET_TAMPERING');
    }
}

module.exports = {
    encodePacket,
    decodePacket
};

