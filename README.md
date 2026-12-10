# TCP File Uploader

A lightweight file transfer application built with Node.js
and TypeScript using the TCP protocol.

The application transfers files from a client to a server
using streams, allowing large files to be processed without
loading their entire contents into memory.

## Features

- TCP-based file transfer
- Text and binary file support
- Stream-based file processing
- Memory-efficient handling of large files
- Backpressure handling
- Upload progress tracking
- Command-line file path arguments
- Server-side file storage
- Upload completion confirmation
- File and connection error handling

## Technologies

- Node.js
- TypeScript
- TCP
- Net API (node:net)
- File System API
- Readable Streams
- Writable Streams
- Buffer
- TSX

## Getting Started

Install dependencies:

```bash
npm install
```

Start the server:

```bash
npm run dev:server
```

Open another terminal and upload a file:

```bash
npm run dev:client -- testing.txt
```

The server runs locally at `127.0.0.1:5050`.

## Usage

1. Start the TCP server.
2. Run the client with the path to the file.
3. Monitor the upload progress in the terminal.
4. Wait for the server to confirm the upload.
5. Find the uploaded file in the `storage/` directory.

Files can be uploaded using relative or absolute paths.

Example:

```bash
npm run dev:client -- "path/to/file.pdf"
```

Existing files with the same name are overwritten.
File names containing the protocol delimiter `-------`
are not supported.

## How It Works

The client establishes a TCP connection and sends a header
containing the file name, followed by the binary file content.

The file is read and transferred in chunks using a readable
stream. The server receives the data and writes it to a file
using a writable stream.

Backpressure is handled using pause(), resume(), and
drain events.

Once the write stream finishes, the server sends an
upload completion confirmation to the client.

## Build

Check TypeScript types:

```bash
npm run typecheck
```

Build the project:

```bash
npm run build
```

Run the compiled server:

```bash
npm run start:server
```

Run the compiled client:

```bash
npm run start:client -- testing.txt
```
