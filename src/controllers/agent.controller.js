import agent from "../services/agent.service.js";
import searchAndBuild from "../services/searchAndBuild.service.js";

async function agentController(req, res) {
  try {
    const { topic, countryCode } = req.body;
    if (!topic || !countryCode) {
      return res.status(400).json({
        error: "Topic and country code are required",
      });
    }

    const context = await searchAndBuild(topic, countryCode);
    const result = await agent(context, topic);
    return res.json(result);
  } catch (error) {
    return res.status(500).json({
      error: "An error occurred while processing the request",
      message: error.message,
    });
  }
}

export default agentController;
