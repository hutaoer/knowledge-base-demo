import { ChatAlibabaTongyi } from "@langchain/community/chat_models/alibaba_tongyi";
import { config } from "@/lib/config";

let llm: ChatAlibabaTongyi | null = null;

export function getChatModel(): ChatAlibabaTongyi {
  if (!llm) {
    llm = new ChatAlibabaTongyi({
      alibabaApiKey: config.dashscopeApiKey,
      model: config.chatModel,
      temperature: 0.2,
      streaming: true,
    });
  }
  return llm;
}
