// Should the coach act on this short message (true), or is it a real question for the AI (false)? Use in nvcIntent() before the NVW list.
function askIsAboutMe(q) {
  var t = " " + String(q).toLowerCase().replace(/[\u2018\u2019\u02BC]/g, "'").replace(/[^\p{L}\p{N}' ]+/gu, " ").replace(/\s+/g, " ") + " ";
  // direct asks the coach can always open
  if (/ what (should|can|do) i (eat|drink|have)( now| today| tonight| for (breakfast|lunch|dinner|a snack))? $| (what's|whats) for (breakfast|lunch|dinner)| how am i doing| am i improving| (can't|cant|cannot) sleep $|吃什么|makan apa/.test(t) && !/ (before|after|if|when|because) /.test(t)) return true;
  if (/ (not|isn't|isnt|never|no longer) (really |that |so |even )?(tired|sleepy|hungry|stressed|nervous|anxious|worried|thirsty)/.test(t)) return false; // "I'm not tired"
  if (/ (tired|exhausted|sick|worried|nervous|anxious|stressed) (of|by|for) /.test(t)) return false; // "tired of my friend being mean"
  if (/ (my|your|his|her|the) (friend|friends|best friend|bestie|sister|brother|mum|mom|dad|parents|teacher|dog|cat|pet|plant|cousin|classmate|team|crush)s? /.test(t)) return false; // about someone else
  if (/^ (so |but |and |hey |ok )?(why|how|what|whats|what's|when|where|who|which|is|are|was|do|does|did|can|could|should|would|will|tell me|explain|help me (with|understand|study|write|solve)|write|give me) /.test(t)) return false; // a question
  if (/为什么|为何|怎么|怎样|多少|吗 ?$|什么是|kenapa|macam mana|bagaimana|berapa/.test(t)) return false;
  return true;
}
if (typeof module !== "undefined") module.exports = askIsAboutMe;
