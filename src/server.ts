import * as net from "node:net";
import { createWriteStream } from "node:fs";
import type { WriteStream } from "node:fs";

const PORT = 5050;
const HOST = "127.0.0.1";

const server = net.createServer({
  allowHalfOpen: true,
});

server.on("connection", (socket) => {
  console.log("New connection!");

  let fileWriteStream: WriteStream | undefined;
  let header = Buffer.alloc(0);

  socket.on("data", (data: Buffer) => {
    if (!fileWriteStream) {
      header = Buffer.concat([header, data]);

      const indexOfDivider = header.indexOf("-------");

      if (indexOfDivider === -1) {
        if (header.length > 4096) {
          socket.destroy();
        }

        return;
      }

      const fileName = header.subarray(10, indexOfDivider).toString("utf-8");

      if (
        indexOfDivider > 4096 ||
        !header.subarray(0, 10).equals(Buffer.from("fileName: ")) ||
        !fileName ||
        fileName === "." ||
        fileName === ".." ||
        /[<>:"/\\|?*\x00-\x1f]/.test(fileName)
      ) {
        console.error("Invalid file header or file name.");
        socket.destroy();
        return;
      }

      const stream = createWriteStream(`storage/${fileName}`);

      fileWriteStream = stream;

      stream.on("drain", () => {
        socket.resume();
      });

      stream.on("error", (error) => {
        console.error("File write error:", error.message);
        socket.destroy();
      });

      stream.on("finish", () => {
        console.log(`The file ${fileName} was successfully received.`);

        socket.end("OK\n");
      });

      // Write the file content without the header
      if (!stream.write(header.subarray(indexOfDivider + 7))) {
        socket.pause();
      }

      header = Buffer.alloc(0);
    } else {
      if (!fileWriteStream.write(data)) {
        socket.pause();
      }
    }
  });

  socket.on("end", () => {
    if (!fileWriteStream) {
      socket.destroy();
      return;
    }

    fileWriteStream.end();

    console.log("Connection ended!");
  });

  socket.on("error", (error) => {
    console.error("Socket error:", error.message);
  });

  socket.on("close", () => {
    if (fileWriteStream && !fileWriteStream.writableFinished) {
      fileWriteStream.destroy();
    }
  });
});

server.listen(PORT, HOST, () => {
  console.log("Uploader server opened on", server.address());
});

server.on("error", (error) => {
  console.error("Server error:", error.message);
  process.exitCode = 1;
});
