import * as net from "node:net";
import * as fs from "node:fs/promises";
import * as path from "node:path";

const PORT = 5050;
const HOST = "127.0.0.1";

const showProgress = (percentage: number): void => {
  if (process.stdout.isTTY) {
    process.stdout.clearLine(0);
    process.stdout.cursorTo(0);
    process.stdout.write(`Uploading... ${percentage}%`);

    if (percentage === 100) console.log();
  } else {
    console.log(`Uploading... ${percentage}%`);
  }
};

(async () => {
  const filePath = process.argv[2];

  if (!filePath) {
    console.error("Please provide a file path.");
    process.exitCode = 1;
    return;
  }

  const fileName = path.basename(filePath);

  if (fileName.includes("-------")) {
    throw new Error("The file name must not contain -------.");
  }

  const fileHandle = await fs.open(filePath, "r");

  const stats = await fileHandle.stat().catch(async (error: unknown) => {
    await fileHandle.close();
    throw error;
  });

  if (!stats.isFile()) {
    await fileHandle.close();
    throw new Error("The provided path is not a file.");
  }

  const fileReadStream = fileHandle.createReadStream();
  const fileSize = stats.size;

  // For showing the upload progress
  let uploadedPercentage = 0;
  let bytesUploaded = 0;

  let response = "";

  const socket = net.createConnection({ host: HOST, port: PORT }, () => {
    socket.write(`fileName: ${fileName}-------`);

    showProgress(0);

    // Reading from the source file
    fileReadStream.on("data", (data: Buffer) => {
      if (!socket.write(data)) {
        fileReadStream.pause();
      }

      bytesUploaded += data.length;

      const newPercentage = Math.floor((bytesUploaded / fileSize) * 100);

      if (newPercentage !== uploadedPercentage) {
        uploadedPercentage = newPercentage;

        showProgress(uploadedPercentage);
      }
    });

    fileReadStream.on("end", () => {
      if (fileSize === 0) showProgress(100);

      socket.end();
    });
  });

  socket.on("drain", () => {
    fileReadStream.resume();
  });

  socket.setEncoding("utf-8");

  socket.on("data", (data: string) => {
    response += data;
  });

  fileReadStream.on("error", (error) => {
    console.error("File read error:", error.message);
    process.exitCode = 1;

    socket.destroy();
  });

  socket.on("error", (error) => {
    console.error("Connection error:", error.message);
    process.exitCode = 1;
  });

  socket.on("close", () => {
    fileReadStream.destroy();

    if (response === "OK\n" && process.exitCode !== 1) {
      console.log("The file was successfully uploaded!");
    } else if (process.exitCode !== 1) {
      console.error("The server did not confirm the upload.");
      process.exitCode = 1;
    }
  });
})().catch((error: unknown) => {
  console.error("Upload error:", error);
  process.exitCode = 1;
});
