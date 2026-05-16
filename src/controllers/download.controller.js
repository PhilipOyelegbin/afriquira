function downloadController(req, res) {
  const { filename } = req.params;
  const filePath = `./outputs/${filename}`;
  res.download(filePath, (err) => {
    if (err) {
      res.status(404).json({ error: "File not found" });
    }
  });
}

export default downloadController;
